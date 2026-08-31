from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from backend.models.message import MessageRole

class CitationResponse(BaseModel):
    id: str
    document_id: str
    page_number: int
    chunk_id: str
    citation_number: int
    document_filename: str
    chunk_text: str
    
    class Config:
        from_attributes = True

class ChatMessageResponse(BaseModel):
    id: str
    role: str
    content: str
    created_at: datetime
    citations: Optional[List[CitationResponse]] = []
    
    class Config:
        from_attributes = True

class ChatDetailResponse(BaseModel):
    id: str
    title: str
    created_at: datetime
    updated_at: datetime
    messages: List[ChatMessageResponse]

class ChatSessionResponse(BaseModel):
    id: str
    title: str
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class ChatListResponse(BaseModel):
    sessions: List[ChatSessionResponse]
    total: int
    limit: int
    offset: int

class ChatRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)
    chat_id: Optional[str] = None
    collection_id: Optional[str] = None
    tags: Optional[List[str]] = None

class ChatResponse(BaseModel):
    answer: str
    citations: List[CitationResponse]
    message_id: str
    chat_id: str
