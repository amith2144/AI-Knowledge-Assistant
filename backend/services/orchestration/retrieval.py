import logging
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from backend.models.document import Document

from backend.providers.embeddings.gemini import generate_embeddings
from backend.providers.vectorstore.chroma import search_embeddings

logger = logging.getLogger(__name__)

def retrieve_relevant_chunks(
    query: str, 
    limit: int = 5, 
    distance_threshold: float = 1.2,
    collection_id: Optional[str] = None,
    db: Optional[Session] = None
) -> List[Dict[str, Any]]:
    """
    Retrieves document chunks that are semantically similar to the provided query.
    
    Args:
        query: The natural language question to search for.
        limit: The maximum number of results to retrieve from the vector database.
        distance_threshold: The maximum acceptable distance score. Chunks with a distance
                            greater than this will be discarded as irrelevant.
        collection_id: Optional ID of the collection to restrict the search to.
        db: Optional database session required if collection_id is provided.
                            
    Returns:
        A list of dictionaries containing structured chunk data. Returns an empty
        list if no chunks meet the distance threshold or if the collection is empty.
    """
    logger.info(f"Starting retrieval for query: '{query}'")
    
    try:
        # 1. Embed the query
        logger.info("Generating embedding for query...")
        query_embeddings = generate_embeddings([query])
        
        if not query_embeddings or len(query_embeddings) == 0:
            logger.error("Failed to generate embedding for query.")
            return []
            
        query_vector = query_embeddings[0]
        
        where_clause = None
        if collection_id and db:
            docs = db.query(Document.id).filter(Document.collection_id == collection_id).all()
            valid_doc_ids = [doc.id for doc in docs]
            if not valid_doc_ids:
                logger.info(f"No documents found in collection {collection_id}. Short-circuiting retrieval.")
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
        
        if not raw_results:
            logger.info("No results found in vector database.")
            return []
            
        # 3. Apply distance threshold and format results
        filtered_results = []
        for result in raw_results:
            distance = result.get("distance", float("inf"))
            
            if distance > distance_threshold:
                logger.debug(f"Discarding chunk {result['id']} (distance {distance:.4f} > {distance_threshold})")
                continue
                
            metadata = result.get("metadata", {})
            
            # Format according to architecture decisions
            formatted_chunk = {
                "chunk_id": result.get("id", ""),
                "chunk_text": result.get("document", ""),
                "document_id": metadata.get("document_id", ""),
                "filename": metadata.get("filename", "Unknown Document"),
                "page_number": metadata.get("page_number", 0),
                "chunk_index": metadata.get("chunk_index", 0),
                "similarity_score": distance
            }
            filtered_results.append(formatted_chunk)
            
        logger.info(f"Retrieved {len(filtered_results)} relevant chunks after threshold filtering.")
        return filtered_results
        
    except Exception as e:
        logger.error(f"Retrieval pipeline failed: {str(e)}")
        return []
