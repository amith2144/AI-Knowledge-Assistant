from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, BackgroundTasks, Query, Path, Response, Body
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
import logging

from backend.database.session import get_db
from backend.models.document import Document, DocumentStatus
from backend.models.message import Message, MessageRole
from backend.schemas.document import (
    DocumentResponse, 
    DocumentListResponse, 
    DashboardStatsResponse, 
    PinDocumentRequest,
    DocumentUpdateCollection,
    DocumentUpdateTags
)
from datetime import datetime, timedelta
import os
from fastapi.responses import StreamingResponse
import io
from backend.services.storage.minio import MinioStorageService
from backend.services.orchestration.indexing import index_document
from backend.providers.vectorstore.chroma import delete_embeddings_by_document_id

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/documents", tags=["Documents"])

@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Uploads a PDF document, saves it to disk, creates a DB record,
    and schedules the indexing pipeline via FastAPI BackgroundTasks.
    """
    # 1. Save file to MinIO
    file_info = await MinioStorageService.save_file(file)
        
    # 2. Create database record
    new_doc = Document(
        filename=file_info["filename"],
        original_filename=file_info["original_filename"],
        file_path=file_info["file_path"],
        file_type=file_info["file_type"],
        status=DocumentStatus.PENDING.value
    )
    db.add(new_doc)
    db.commit()
    db.refresh(new_doc)
    
    # 3. Schedule indexing as a background task
    # The indexing function creates its own DB session and handles exceptions.
    background_tasks.add_task(index_document, new_doc.id)
    
    # 4. Return immediately with status PENDING
    return new_doc

@router.get("/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(db: Session = Depends(get_db)):
    # 1. Total documents (ready)
    total_docs = db.query(Document).filter(Document.status == DocumentStatus.READY.value).count()
    
    # 2. Total size bytes
    total_size = 0
    try:
        from backend.services.storage.minio import MinioStorageService
        total_size = MinioStorageService.get_total_size()
    except Exception:
        pass
            
    # 3. Recently updated
    recent = db.query(Document).order_by(Document.upload_date.desc()).limit(4).all()
    recently_updated = [doc.original_filename.replace(".pdf", "") for doc in recent]
    
    # 4. Queries this week
    one_week_ago = datetime.utcnow() - timedelta(days=7)
    queries = db.query(Message).filter(Message.role == MessageRole.USER.value, Message.timestamp >= one_week_ago).count()
    
    # 5. Pinned documents
    pinned = db.query(Document).filter(Document.is_pinned == True).count()
    
    return {
        "total_documents": total_docs,
        "total_size_bytes": total_size,
        "recently_updated": recently_updated,
        "queries_this_week": queries,
        "pinned_documents": pinned
    }

@router.get("", response_model=DocumentListResponse)
def get_documents(
    limit: int = Query(10, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    """
    Retrieves a paginated list of uploaded documents, ordered by newest first.
    """
    total_count = db.query(Document).count()
    
    documents = (
        db.query(Document)
        .order_by(Document.upload_date.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    from backend.models.chunk import Chunk
    updated_any = False
    for doc in documents:
        if doc.status == DocumentStatus.FAILED.value:
            chunk_count = db.query(Chunk).filter(Chunk.document_id == doc.id).count()
            if chunk_count > 0:
                doc.status = DocumentStatus.READY.value
                doc.error_message = None
                updated_any = True
    if updated_any:
        db.commit()
    
    return {
        "documents": documents,
        "total": total_count,
        "limit": limit,
        "offset": offset
    }

@router.get("/tags")
def get_all_tags(db: Session = Depends(get_db)):
    """
    Retrieves a distinct list of all tags currently in use across all documents.
    """
    from sqlalchemy import text
    try:
        # Works on PostgreSQL JSON
        result = db.execute(text("SELECT DISTINCT json_array_elements_text(tags) FROM documents WHERE tags IS NOT NULL")).fetchall()
        return sorted([row[0] for row in result if row[0]])
    except Exception as e:
        logger.error(f"Error fetching tags: {e}")
        return []

@router.delete("/{document_id}", status_code=204)
def delete_document(
    document_id: str = Path(...),
    db: Session = Depends(get_db)
):
    """
    Deletes a document from the database, removes its physical file, 
    and removes its vector embeddings from ChromaDB.
    """
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    # 1. Delete the physical file (silently handles "file not found")
    try:
        if doc.file_path.startswith("documents/"):
            MinioStorageService.delete_file(doc.file_path)
        else:
            # Legacy local file
            if os.path.exists(doc.file_path):
                os.remove(doc.file_path)
    except Exception as e:
        logger.error(f"Unexpected error deleting file {doc.file_path}: {e}")
        # We don't raise here to ensure DB record and ChromaDB are still cleaned up

    # 2. Delete vectors from ChromaDB
    try:
        delete_embeddings_by_document_id(collection_name="knowledge_base", document_id=document_id)
    except Exception as e:
        logger.error(f"Error deleting embeddings for {document_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete vector embeddings. Database record preserved.")

    # 3. Delete from SQLite (ON DELETE CASCADE handles chunks/embeddings)
    db.delete(doc)
    db.commit()
    
    return Response(status_code=204)

@router.patch("/{document_id}/pin", response_model=DocumentResponse)
def toggle_document_pin(
    document_id: str = Path(...),
    payload: PinDocumentRequest = Body(...),
    db: Session = Depends(get_db)
):
    """
    Toggles or sets the pinned status of a document.
    """
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    doc.is_pinned = payload.is_pinned
    db.commit()
    db.refresh(doc)
    return doc

@router.get("/{document_id}/download")
def download_document(
    document_id: str = Path(...),
    db: Session = Depends(get_db)
):
    """
    Downloads the original file of a document.
    """
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    if doc.file_path.startswith("documents/"):
        # Fetch from MinIO
        try:
            content = MinioStorageService.get_file_bytes(doc.file_path)
            return StreamingResponse(
                io.BytesIO(content), 
                media_type="application/octet-stream",
                headers={"Content-Disposition": f'attachment; filename="{doc.original_filename}"'}
            )
        except Exception as e:
            raise HTTPException(status_code=404, detail="File not found in storage")
    else:
        # Legacy local file
        if not os.path.exists(doc.file_path):
            raise HTTPException(status_code=404, detail="Physical file not found on server")
            
        return FileResponse(
            path=doc.file_path,
            filename=doc.original_filename,
            media_type="application/octet-stream"
        )

@router.get("/{document_id}/chunks")
def get_document_chunks(
    document_id: str = Path(...),
    db: Session = Depends(get_db)
):
    """
    Retrieves all text chunks and page numbers associated with a document.
    """
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    from backend.models.chunk import Chunk
    chunks = db.query(Chunk).filter(Chunk.document_id == document_id).order_by(Chunk.page_number.asc(), Chunk.chunk_index.asc()).all()
    
    return {
        "document_id": doc.id,
        "filename": doc.original_filename,
        "status": doc.status,
        "is_pinned": doc.is_pinned,
        "upload_date": doc.upload_date,
        "chunks": [
            {
                "id": c.id,
                "page_number": c.page_number,
                "chunk_index": c.chunk_index,
                "content": c.content
            }
            for c in chunks
        ]
    }

@router.post("/{document_id}/retry", response_model=DocumentResponse)
def retry_document_indexing(
    background_tasks: BackgroundTasks,
    document_id: str = Path(...),
    db: Session = Depends(get_db)
):
    """
    Retries the indexing pipeline for a failed or partially indexed document.
    """
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    doc.status = DocumentStatus.PENDING.value
    doc.error_message = None
    db.commit()
    db.refresh(doc)
    
    background_tasks.add_task(index_document, doc.id)
    return doc

@router.patch("/{document_id}/collection", response_model=DocumentResponse)
def update_document_collection(
    document_id: str = Path(...),
    payload: DocumentUpdateCollection = Body(...),
    db: Session = Depends(get_db)
):
    """
    Assigns or unassigns a document to a collection.
    """
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    if payload.collection_id is not None:
        from backend.models.collection import Collection
        coll = db.query(Collection).filter(Collection.id == payload.collection_id).first()
        if not coll:
            raise HTTPException(status_code=404, detail="Collection not found")
            
    doc.collection_id = payload.collection_id
    db.commit()
    db.refresh(doc)
    return doc

@router.patch("/{document_id}/tags", response_model=DocumentResponse)
def update_document_tags(
    document_id: str = Path(...),
    payload: DocumentUpdateTags = Body(...),
    db: Session = Depends(get_db)
):
    """
    Overwrites the tags array for a document.
    """
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    # Standardize tags: strip whitespace and remove empty strings
    clean_tags = [t.strip() for t in payload.tags if t.strip()]
    doc.tags = clean_tags
    db.commit()
    db.refresh(doc)
    return doc
