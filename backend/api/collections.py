from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List

from backend.database.session import get_db
from backend.models.collection import Collection
from backend.models.document import Document
from backend.schemas.collection import CollectionCreate, CollectionUpdate, CollectionResponse
from backend.schemas.document import DocumentResponse

router = APIRouter(prefix="/collections", tags=["Collections"])

@router.post("", response_model=CollectionResponse, status_code=status.HTTP_201_CREATED)
def create_collection(collection_in: CollectionCreate, db: Session = Depends(get_db)):
    db_collection = Collection(
        name=collection_in.name,
        description=collection_in.description,
        color=collection_in.color
    )
    db.add(db_collection)
    db.commit()
    db.refresh(db_collection)
    
    # Newly created collection has 0 documents
    response = CollectionResponse.model_validate(db_collection)
    response.document_count = 0
    return response

@router.get("", response_model=List[CollectionResponse])
def get_collections(db: Session = Depends(get_db)):
    # Query collections and annotate with document_count
    results = (
        db.query(
            Collection,
            func.count(Document.id).label("document_count")
        )
        .outerjoin(Document, Collection.id == Document.collection_id)
        .group_by(Collection.id)
        .order_by(Collection.created_at.desc())
        .all()
    )
    
    collections_out = []
    for collection, doc_count in results:
        resp = CollectionResponse.model_validate(collection)
        resp.document_count = doc_count
        collections_out.append(resp)
        
    return collections_out

@router.get("/{collection_id}", response_model=CollectionResponse)
def get_collection(collection_id: str, db: Session = Depends(get_db)):
    result = (
        db.query(
            Collection,
            func.count(Document.id).label("document_count")
        )
        .outerjoin(Document, Collection.id == Document.collection_id)
        .filter(Collection.id == collection_id)
        .group_by(Collection.id)
        .first()
    )
    
    if not result:
        raise HTTPException(status_code=404, detail="Collection not found")
        
    collection, doc_count = result
    resp = CollectionResponse.model_validate(collection)
    resp.document_count = doc_count
    return resp

@router.patch("/{collection_id}", response_model=CollectionResponse)
def update_collection(collection_id: str, collection_in: CollectionUpdate, db: Session = Depends(get_db)):
    collection = db.query(Collection).filter(Collection.id == collection_id).first()
    if not collection:
        raise HTTPException(status_code=404, detail="Collection not found")
        
    update_data = collection_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(collection, field, value)
        
    db.commit()
    db.refresh(collection)
    
    # We must also get the document count to satisfy the response model
    doc_count = db.query(Document).filter(Document.collection_id == collection.id).count()
    resp = CollectionResponse.model_validate(collection)
    resp.document_count = doc_count
    return resp

@router.delete("/{collection_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_collection(collection_id: str, db: Session = Depends(get_db)):
    collection = db.query(Collection).filter(Collection.id == collection_id).first()
    if not collection:
        raise HTTPException(status_code=404, detail="Collection not found")
        
    # Deleting the collection will trigger ON DELETE SET NULL on documents
    db.delete(collection)
    db.commit()
