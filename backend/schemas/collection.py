from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class CollectionBase(BaseModel):
    name: str = Field(..., description="The name of the collection")
    description: Optional[str] = Field(None, description="Optional description of the collection")
    color: Optional[str] = Field(None, description="Optional hex or hsl color code for the collection badge")

class CollectionCreate(CollectionBase):
    pass

class CollectionUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    color: Optional[str] = None

class CollectionResponse(CollectionBase):
    id: str
    created_at: datetime
    document_count: int = Field(0, description="Number of documents assigned to this collection")
    
    class Config:
        from_attributes = True
