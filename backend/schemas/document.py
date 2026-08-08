from pydantic import BaseModel
from datetime import datetime
from typing import List
from backend.models.document import DocumentStatus

class DocumentBase(BaseModel):
    filename: str
    original_filename: str
    status: DocumentStatus

class DocumentResponse(DocumentBase):
    id: str
    upload_date: datetime
    
    class Config:
        from_attributes = True

class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total_count: int
    limit: int
    offset: int
