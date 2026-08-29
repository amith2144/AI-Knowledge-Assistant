from sqlalchemy import Column, String, DateTime, Enum, Boolean, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
import uuid

from backend.database.session import Base

class DocumentStatus(str, enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    READY = "ready"
    FAILED = "failed"

class Document(Base):
    __tablename__ = "documents"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    filename = Column(String, nullable=False, unique=True)
    original_filename = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    file_type = Column(String, default="pdf", nullable=False)
    collection_id = Column(String, ForeignKey("collections.id", ondelete="SET NULL"), nullable=True)
    tags = Column(JSON, nullable=True)
    upload_date = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(String, default=DocumentStatus.PENDING.value, nullable=False)
    error_message = Column(String, nullable=True)
    is_pinned = Column(Boolean, default=False, nullable=False)

    # Relationships
    collection = relationship("Collection", back_populates="documents")
