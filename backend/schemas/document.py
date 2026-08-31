from pydantic import BaseModel, Field
from datetime import datetime
from typing import List, Optional
from backend.models.document import DocumentStatus

class DocumentBase(BaseModel):
    filename: str
    original_filename: str
    status: DocumentStatus

class DocumentResponse(DocumentBase):
    id: str
    upload_date: datetime
    is_pinned: bool = False
    collection_id: Optional[str] = None
    tags: Optional[List[str]] = None
    file_type: Optional[str] = None
    
    class Config:
        from_attributes = True

class PinDocumentRequest(BaseModel):
    is_pinned: bool

class DocumentUpdateCollection(BaseModel):
    collection_id: Optional[str] = Field(None, description="The ID of the collection to assign to, or null to unassign")

class DocumentUpdateTags(BaseModel):
    tags: List[str] = Field(default_factory=list, description="A list of tags for the document")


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
