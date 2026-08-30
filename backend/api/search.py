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

STOP_WORDS = {
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'to', 'from', 'in', 'out',
    'on', 'off', 'over', 'under', 'again', 'further', 'then', 'once',
    'here', 'there', 'when', 'where', 'why', 'how', 'all', 'any', 'both',
    'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor',
    'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 's', 't',
    'can', 'will', 'just', 'don', 'should', 'now', 'of', 'and', 'or', 'for', 'with', 'it'
}

def calculate_hybrid_score(query: str, chunk_text: str, vector_score: float) -> float:
    """
    Calculates a hybrid score combining vector similarity with exact phrase and keyword match boosts.
    """
    base_score = float(vector_score)
    text_lower = chunk_text.lower()
    query_lower = query.lower().strip()

    # Exact phrase boost
    if query_lower in text_lower:
        base_score += 2.5

    # Keyword match ratio boost
    keywords = [w for w in re.findall(r'\w+', query_lower) if w not in STOP_WORDS and len(w) > 1]
    if keywords:
        matches = sum(1 for kw in keywords if kw in text_lower)
        ratio = matches / len(keywords)
        base_score += ratio * 1.5

    return round(base_score, 4)

@router.get("", response_model=List[Dict[str, Any]])
def search_knowledge_base(
    q: str = Query(..., min_length=1),
    limit: int = Query(20, ge=1, le=50),
    collection_id: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """
    Performs hybrid semantic vector search and keyword search across all indexed document chunks,
    reranking results by exact phrase and keyword relevance.
    """
    query_str = q.strip()
    if not query_str:
        return []

    # 1. Semantic Retrieval via ChromaDB vector search
    retrieved = []
    try:
        retrieved = retrieve_relevant_chunks(query=query_str, limit=limit, distance_threshold=1.8, collection_id=collection_id, db=db)
    except Exception as e:
        logger.warning(f"Vector search failed, falling back to keyword search: {e}")

    results = []
    seen_chunk_ids = set()

    # Format vector results
    for chunk in retrieved:
        chunk_id = chunk.get("chunk_id")
        if not chunk_id or chunk_id in seen_chunk_ids:
            continue

        seen_chunk_ids.add(chunk_id)
        doc_id = chunk.get("document_id")
        doc = db.query(Document).filter(Document.id == doc_id).first() if doc_id else None
        chunk_text = chunk.get("chunk_text", "")
        v_score = chunk.get("similarity_score", 0.0)

        hybrid_score = calculate_hybrid_score(query_str, chunk_text, v_score)

        results.append({
            "chunk_id": chunk_id,
            "document_id": doc_id,
            "document_filename": doc.original_filename if doc else chunk.get("filename", "Unknown Document"),
            "page_number": chunk.get("page_number", 0),
            "chunk_text": chunk_text,
            "score": hybrid_score
        })

    # 2. Text Keyword Search Fallback in SQLite if vector search returned fewer results
    if len(results) < limit:
        query = db.query(Chunk).filter(Chunk.content.ilike(f"%{query_str}%"))
        
        if collection_id:
            query = query.join(Document, Chunk.document_id == Document.id).filter(Document.collection_id == collection_id)
            
        keyword_chunks = query.limit(limit - len(results)).all()
        for c in keyword_chunks:
            if c.id in seen_chunk_ids:
                continue
            seen_chunk_ids.add(c.id)
            doc = db.query(Document).filter(Document.id == c.document_id).first()
            h_score = calculate_hybrid_score(query_str, c.content, 0.5)
            results.append({
                "chunk_id": c.id,
                "document_id": c.document_id,
                "document_filename": doc.original_filename if doc else "Unknown Document",
                "page_number": c.page_number,
                "chunk_text": c.content,
                "score": h_score
            })

    # Sort final results by hybrid score descending
    results.sort(key=lambda r: r["score"], reverse=True)

    return results
