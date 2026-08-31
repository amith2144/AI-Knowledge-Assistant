import logging
import re
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from backend.models.document import Document
from backend.models.chunk import Chunk

from backend.providers.embeddings.gemini import generate_embeddings
from backend.providers.vectorstore.chroma import search_embeddings

logger = logging.getLogger(__name__)

STOP_WORDS = {
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'to', 'from', 'in', 'out',
    'on', 'off', 'over', 'under', 'again', 'further', 'then', 'once',
    'here', 'there', 'when', 'where', 'why', 'how', 'all', 'any', 'both',
    'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor',
    'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 's', 't',
    'can', 'will', 'just', 'don', 'should', 'now', 'of', 'and', 'or', 'for', 'with', 'it',
    'my', 'your', 'his', 'her', 'their', 'our', 'what', 'who', 'whom', 'this', 'that', 'these', 'those'
}

def calculate_hybrid_score(query: str, chunk_text: str, vector_distance: float) -> float:
    """
    Calculates a hybrid score combining vector similarity with exact phrase and keyword match boosts.
    Distance is converted to a similarity score where higher is better.
    """
    # Convert ChromaDB L2 distance (0 to 2) to a similarity score (1 to 0)
    base_similarity = max(0.0, 1.0 - (float(vector_distance) / 2.0))
    
    text_lower = chunk_text.lower()
    query_lower = query.lower().strip()

    # Exact phrase boost
    if query_lower in text_lower:
        base_similarity += 2.5

    # Keyword match ratio boost
    keywords = [w for w in re.findall(r'\w+', query_lower) if w not in STOP_WORDS and len(w) > 1]
    if keywords:
        matches = sum(1 for kw in keywords if kw in text_lower)
        ratio = matches / len(keywords)
        base_similarity += ratio * 1.5

    return round(base_similarity, 4)

def retrieve_relevant_chunks(
    query: str, 
    limit: int = 5, 
    distance_threshold: float = 0.85,
    collection_id: Optional[str] = None,
    tags: Optional[List[str]] = None,
    db: Optional[Session] = None
) -> List[Dict[str, Any]]:
    """
    Retrieves document chunks that are semantically similar to the provided query
    and applies a keyword fallback and hybrid scoring reranker.
    """
    logger.info(f"Starting retrieval for query: '{query}'")
    
    query_str = query.strip()
    if not query_str:
        return []
        
    results = []
    seen_chunk_ids = set()
    
    try:
        # 1. Embed the query
        logger.info("Generating embedding for query...")
        query_embeddings = generate_embeddings([query_str])
        
        if query_embeddings and len(query_embeddings) > 0:
            query_vector = query_embeddings[0]
            
            where_clause = None
            if (collection_id or tags) and db:
                query_docs = db.query(Document.id)
                
                if collection_id:
                    query_docs = query_docs.filter(Document.collection_id == collection_id)
                    
                if tags:
                    from sqlalchemy import or_, cast, String
                    # Match documents that contain ANY of the requested tags
                    tag_filters = [cast(Document.tags, String).like(f'%"{tag}"%') for tag in tags]
                    if tag_filters:
                        query_docs = query_docs.filter(or_(*tag_filters))
                        
                docs = query_docs.all()
                valid_doc_ids = [doc.id for doc in docs]
                
                if not valid_doc_ids:
                    logger.info("No documents found matching the collection/tags filters. Short-circuiting retrieval.")
                    return []
                where_clause = {"document_id": {"$in": valid_doc_ids}}
            
            # 2. Similarity search in ChromaDB
            logger.info(f"Searching ChromaDB for top {limit} results with where={where_clause}...")
            raw_results = search_embeddings(
                collection_name="knowledge_base",
                query_embedding=query_vector,
                limit=limit,
                where=where_clause
            )
            
            # 3. Filter out orphaned chunks and format results
            if raw_results:
                # Get all chunk IDs returned by ChromaDB
                chroma_chunk_ids = [r.get("id") for r in raw_results if r.get("id")]
                
                valid_chunk_ids = set()
                if db and chroma_chunk_ids:
                    # Query SQLite to ensure these chunks actually exist in the DB (prevents orphans)
                    valid_chunks = db.query(Chunk.id).filter(Chunk.id.in_(chroma_chunk_ids)).all()
                    valid_chunk_ids = {c.id for c in valid_chunks}
                    
                for result in raw_results:
                    distance = result.get("distance", float("inf"))
                    
                    if distance > distance_threshold:
                        logger.debug(f"Discarding chunk {result['id']} (distance {distance:.4f} > {distance_threshold})")
                        continue
                        
                    chunk_id = result.get("id", "")
                    if chunk_id in seen_chunk_ids:
                        continue
                        
                    if db and chunk_id not in valid_chunk_ids:
                        logger.warning(f"Discarding orphaned ChromaDB chunk: {chunk_id}")
                        continue
                        
                    seen_chunk_ids.add(chunk_id)
                    metadata = result.get("metadata", {})
                    chunk_text = result.get("document", "")
                    doc_id = metadata.get("document_id", "")
                    filename = metadata.get("filename", "Unknown Document")
                    
                    hybrid_score = calculate_hybrid_score(query_str, chunk_text, distance)
                    
                    results.append({
                        "chunk_id": chunk_id,
                        "chunk_text": chunk_text,
                        "document_id": doc_id,
                        "document_filename": filename,
                        "filename": filename, # Keep for backwards compatibility
                        "page_number": metadata.get("page_number", 0),
                        "chunk_index": metadata.get("chunk_index", 0),
                        "score": hybrid_score
                    })
    except Exception as e:
        logger.error(f"Retrieval vector pipeline failed: {str(e)}")

    # 4. Keyword Fallback (if db is available and we need more results)
    if db and len(results) < limit:
        logger.info("Vector results below limit, falling back to keyword search...")
        try:
            sql_query = db.query(Chunk).filter(Chunk.content.ilike(f"%{query_str}%"))
            if collection_id or tags:
                sql_query = sql_query.join(Document, Chunk.document_id == Document.id)
                if collection_id:
                    sql_query = sql_query.filter(Document.collection_id == collection_id)
                if tags:
                    from sqlalchemy import or_, cast, String
                    tag_filters = [cast(Document.tags, String).like(f'%"{tag}"%') for tag in tags]
                    if tag_filters:
                        sql_query = sql_query.filter(or_(*tag_filters))
                
            keyword_chunks = sql_query.limit(limit).all()
            
            for c in keyword_chunks:
                if c.id in seen_chunk_ids:
                    continue
                    
                seen_chunk_ids.add(c.id)
                doc = db.query(Document).filter(Document.id == c.document_id).first()
                filename = doc.original_filename if doc else "Unknown Document"
                
                # Assign a mediocre default vector distance (e.g. 1.0) since it missed semantic search
                hybrid_score = calculate_hybrid_score(query_str, c.content, 1.0)
                
                results.append({
                    "chunk_id": c.id,
                    "chunk_text": c.content,
                    "document_id": c.document_id,
                    "document_filename": filename,
                    "filename": filename,
                    "page_number": c.page_number,
                    "chunk_index": c.chunk_index,
                    "score": hybrid_score
                })
        except Exception as e:
            logger.error(f"Retrieval keyword pipeline failed: {str(e)}")
            
    # 5. Sort final results by hybrid score descending
    results.sort(key=lambda r: r["score"], reverse=True)
    
    # Return top N
    final_results = results[:limit]
    logger.info(f"Retrieved {len(final_results)} chunks after hybrid reranking.")
    return final_results
