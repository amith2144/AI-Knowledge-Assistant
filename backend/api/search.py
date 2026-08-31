from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
import logging
import re
from typing import List, Dict, Any, Optional

from backend.database.session import get_db
from backend.services.orchestration.retrieval import retrieve_relevant_chunks
from backend.models.chunk import Chunk
from backend.models.document import Document

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/search", tags=["Search"])

@router.get("", response_model=List[Dict[str, Any]])
def search_knowledge_base(
    q: str = Query(..., min_length=1),
    limit: int = Query(20, ge=1, le=50),
    collection_id: Optional[str] = Query(None),
    tags: List[str] = Query([]),
    db: Session = Depends(get_db)
):
    """
    Performs hybrid semantic vector search and keyword search across all indexed document chunks,
    reranking results by exact phrase and keyword relevance.
    """
    query_str = q.strip()
    if not query_str:
        return []

    # Semantic Retrieval and Hybrid Keyword Fallback now handled by retrieval service
    try:
        results = retrieve_relevant_chunks(
            query=query_str, 
            limit=limit, 
            collection_id=collection_id, 
            tags=tags,
            db=db
        )
        return results
    except Exception as e:
        logger.error(f"Search API failed: {e}")
        return []
