from sqlalchemy import Column, String, ForeignKey
import uuid
from backend.database.session import Base

class Embedding(Base):
    __tablename__ = "embeddings"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    chunk_id = Column(String, ForeignKey("chunks.id", ondelete="CASCADE"), nullable=False)
    vector_id = Column(String, nullable=False)
    embedding_provider = Column(String, nullable=False)
