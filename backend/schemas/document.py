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
    is_pinned: bool = False
    
    class Config:
        from_attributes = True

class PinDocumentRequest(BaseModel):
    is_pinned: bool


class DocumentListResponse(BaseModel):
    documents: List[DocumentResponse]
    total: int
    limit: int
    offset: int

class DashboardStatsResponse(BaseModel):
    total_documents: int
    total_size_bytes: int
    recently_updated: List[str]
    queries_this_week: int
    pinned_documents: int
