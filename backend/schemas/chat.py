from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from backend.models.message import MessageRole

class CitationResponse(BaseModel):
    id: str
    document_id: str
    page_number: int
    chunk_id: str
    
    class Config:
        from_attributes = True

class ChatMessageResponse(BaseModel):
    id: str
    role: MessageRole
    content: str
    timestamp: datetime
    
    class Config:
        from_attributes = True

class ChatSessionResponse(BaseModel):
    id: str
    title: str
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class ChatListResponse(BaseModel):
    items: List[ChatSessionResponse]
    total_count: int
    limit: int
    offset: int

class ChatRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)
    chat_id: Optional[str] = None

class ChatResponse(BaseModel):
    answer: str
    citations: List[CitationResponse]
    message_id: str
    chat_id: str
