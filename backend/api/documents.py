from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, BackgroundTasks, Query, Path, Response
from sqlalchemy.orm import Session
import logging

from backend.database.session import get_db
from backend.models.document import Document, DocumentStatus
from backend.schemas.document import DocumentResponse, DocumentListResponse
from backend.services.storage.local import LocalStorageService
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
    # 1. Save file locally (validates PDF signature and size)
    file_info = await LocalStorageService.save_file(file)
        
    # 2. Create database record
    new_doc = Document(
        filename=file_info["filename"],
        original_filename=file_info["original_filename"],
        file_path=file_info["file_path"],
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
    
    return {
        "items": documents,
        "total_count": total_count,
        "limit": limit,
        "offset": offset
    }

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
        LocalStorageService.delete_file(doc.file_path)
    except HTTPException as e:
        # Re-raise HTTP exceptions from local storage service (e.g., path traversal, OSError)
        raise
    except Exception as e:
        logger.error(f"Unexpected error deleting file {doc.file_path}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete local file.")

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
