import logging
import time
import uuid
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from backend.database.session import SessionLocal

from backend.models.document import Document, DocumentStatus
from backend.models.chunk import Chunk
from backend.models.embedding import Embedding

from backend.services.documents.extractor import extract_text_from_pdf
from backend.services.documents.chunker import chunk_document
from backend.providers.embeddings.gemini import generate_embeddings
from backend.providers.vectorstore.chroma import add_embeddings

logger = logging.getLogger(__name__)

EMBEDDING_BATCH_SIZE = 100
MAX_RETRIES = 3
INITIAL_RETRY_DELAY = 2

def index_document(document_id: str) -> None:
    """
    Orchestrates the extraction, chunking, embedding, and storing of a document.
    Designed for robustness with batching and atomic commits.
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
        # 1. Extraction
        logger.info("Extracting text...")
        pages_data = extract_text_from_pdf(doc.file_path)
        
        # 2. Chunking
        logger.info("Chunking document...")
        chunks_data = chunk_document(pages_data)
        total_chunks = len(chunks_data)
        logger.info(f"Generated {total_chunks} chunks.")
        
        if total_chunks == 0:
            doc.status = DocumentStatus.COMPLETED.value
            db.commit()
            logger.info("No text chunks generated. Document marked as completed.")
            return
            
        # 3. Batching
        batches = [chunks_data[i:i + EMBEDDING_BATCH_SIZE] for i in range(0, total_chunks, EMBEDDING_BATCH_SIZE)]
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
                        "filename": doc.filename,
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
                
                # If ChromaDB succeeds, commit SQLite transaction
                db.commit()
                logger.info(f"Successfully committed batch {current_batch_num}/{total_batches}")
                
            except Exception as db_err:
                db.rollback()
                raise Exception(f"Failed to store batch {current_batch_num} in databases. Rolled back. Error: {str(db_err)}")
                
        # Complete
        doc.status = DocumentStatus.COMPLETED.value
        db.commit()
        logger.info(f"Successfully finished indexing document {document_id}")
        
    except Exception as e:
        logger.error(f"Pipeline failed for document {document_id}: {str(e)}")
        if doc:
            doc.status = DocumentStatus.FAILED.value
            doc.error_message = str(e)
            db.commit()
        raise e
    finally:
        db.close()
