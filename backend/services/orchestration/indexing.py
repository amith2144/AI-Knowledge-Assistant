import logging
import time
import uuid
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from backend.database.session import SessionLocal

from backend.models.document import Document, DocumentStatus
from backend.models.chunk import Chunk
from backend.models.embedding import Embedding

import os
from backend.services.documents.extractors import extract_document_content
from backend.services.documents.chunker import chunk_document
from backend.services.storage.minio import MinioStorageService
from backend.providers.embeddings.gemini import generate_embeddings
from backend.providers.vectorstore.chroma import add_embeddings

logger = logging.getLogger(__name__)

EMBEDDING_BATCH_SIZE = 100 # Chunks per batch API call
MAX_RETRIES = 5           # Up to 5 retries per batch
INITIAL_RETRY_DELAY = 2

def index_document(document_id: str) -> None:
    """
    Orchestrates extraction, chunking, embedding, and storing of a document.
    Features Resume-From-Checkpoint so partially indexed documents resume
    from their last completed page/chunk without duplicating work.
    """
    db = SessionLocal()
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        logger.error(f"Document {document_id} not found.")
        db.close()
        return

    doc.status = DocumentStatus.PROCESSING.value
    doc.error_message = None
    db.commit()
    
    logger.info(f"Starting indexing for document {document_id}: {doc.filename}")
    
    try:
        # 1. Fetch file content from MinIO or disk
        logger.info("Fetching document content...")
        if os.path.exists(doc.file_path):
            with open(doc.file_path, "rb") as f:
                content_bytes = f.read()
        else:
            content_bytes = MinioStorageService.get_file_bytes(doc.file_path)

        # 2. Format-Agnostic Extraction
        logger.info(f"Extracting text from {doc.original_filename}...")
        extracted_doc = extract_document_content(
            content=content_bytes,
            filename=doc.original_filename,
            file_type=doc.file_type or "pdf"
        )
        pages_data = [{"page_number": p.page_number, "text": p.text} for p in extracted_doc.pages]
        
        # 3. Chunking
        logger.info("Chunking document...")
        chunks_data = chunk_document(pages_data)
        total_chunks = len(chunks_data)
        
        # Check existing indexed chunks by (page_number, chunk_index) for checkpoint resume
        existing_chunks = db.query(Chunk.page_number, Chunk.chunk_index).filter(Chunk.document_id == document_id).all()
        existing_pairs = set((c.page_number, c.chunk_index) for c in existing_chunks if c.page_number is not None)
        
        pending_chunks = [c for c in chunks_data if (c["page_number"], c["chunk_index"]) not in existing_pairs]
        logger.info(f"Total chunks: {total_chunks}. Already indexed: {len(existing_pairs)}. Remaining to index: {len(pending_chunks)}.")
        
        if len(pending_chunks) == 0 or total_chunks == 0:
            doc.status = DocumentStatus.READY.value
            doc.error_message = None
            db.commit()
            logger.info("All text chunks completed. Document marked as READY.")
            return
            
        # 3. Batching remaining un-embedded chunks
        batches = [pending_chunks[i:i + EMBEDDING_BATCH_SIZE] for i in range(0, len(pending_chunks), EMBEDDING_BATCH_SIZE)]
        total_batches = len(batches)
        
        for batch_index, batch in enumerate(batches):
            current_batch_num = batch_index + 1
            logger.info(f"Processing batch {current_batch_num}/{total_batches} ({len(batch)} chunks)")
            
            texts = [c["text"] for c in batch]
            
            # Retry loop for embeddings
            embeddings = None
            for attempt in range(MAX_RETRIES):
                try:
                    embeddings = generate_embeddings(texts)
                    break
                except Exception as e:
                    if attempt == MAX_RETRIES - 1:
                        raise Exception(f"Failed to generate embeddings after {MAX_RETRIES} attempts: {str(e)}")
                    delay = INITIAL_RETRY_DELAY * (2 ** attempt)
                    logger.warning(f"Embedding API error (attempt {attempt+1}/{MAX_RETRIES}). Retrying in {delay}s: {str(e)}")
                    time.sleep(delay)
            
            if not embeddings or len(embeddings) != len(batch):
                raise Exception(f"Mismatch between chunks ({len(batch)}) and generated embeddings ({len(embeddings) if embeddings else 0})")
            
            # Atomic DB and ChromaDB Commit
            try:
                chroma_ids = []
                chroma_metadatas = []
                
                for chunk_dict in batch:
                    chunk_id = str(uuid.uuid4())
                    
                    # Create Chunk record
                    db_chunk = Chunk(
                        id=chunk_id,
                        document_id=document_id,
                        page_number=chunk_dict["page_number"],
                        chunk_index=chunk_dict["chunk_index"],
                        content=chunk_dict["text"]
                    )
                    db.add(db_chunk)
                    
                    # Create Embedding record
                    db_embedding = Embedding(
                        chunk_id=chunk_id,
                        vector_id=chunk_id,
                        embedding_provider="gemini"
                    )
                    db.add(db_embedding)
                    
                    # Prepare Chroma Data
                    chroma_ids.append(chunk_id)
                    chroma_metadatas.append({
                        "document_id": document_id,
                        "filename": doc.original_filename,
                        "page_number": db_chunk.page_number,
                        "chunk_index": db_chunk.chunk_index
                    })
                    
                # Store in ChromaDB
                add_embeddings(
                    collection_name="knowledge_base",
                    ids=chroma_ids,
                    embeddings=embeddings,
                    documents=texts,
                    metadatas=chroma_metadatas
                )
                
                # Commit batch transaction to SQLite
                db.commit()
                logger.info(f"Successfully committed batch {current_batch_num}/{total_batches}")
                
                # Throttle slightly between batches
                if current_batch_num < total_batches:
                    time.sleep(1.2)
                
            except Exception as db_err:
                db.rollback()
                raise Exception(f"Failed to store batch {current_batch_num} in databases. Error: {str(db_err)}")
                
        # Final Completion Check
        total_indexed_now = db.query(Chunk).filter(Chunk.document_id == document_id).count()
        doc.status = DocumentStatus.READY.value
        doc.error_message = None
        db.commit()
        logger.info(f"Finished indexing document {document_id}. Total chunks indexed: {total_indexed_now}/{total_chunks}")
        
    except Exception as e:
        logger.error(f"Pipeline error for document {document_id}: {str(e)}")
        if doc:
            doc.status = DocumentStatus.FAILED.value
            err_str = str(e)
            if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str or "quota" in err_str.lower():
                doc.error_message = "Daily Gemini Embedding Quota (1,000 requests/day) reached on your API key. Click Resume when quota resets."
            else:
                doc.error_message = err_str
            db.commit()
    finally:
        db.close()
