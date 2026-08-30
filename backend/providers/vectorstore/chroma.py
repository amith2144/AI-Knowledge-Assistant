import os
import chromadb
from chromadb.config import Settings as ChromaSettings
from backend.config.settings import get_settings

settings = get_settings()

# Get the base directory for Chroma data, defaulting to a local directory within the project
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
CHROMA_PERSIST_DIR = os.path.join(BASE_DIR, settings.chroma_persist_dir)

# Initialize the persistent ChromaDB client
chroma_client = chromadb.PersistentClient(
    path=CHROMA_PERSIST_DIR,
    settings=ChromaSettings(
        anonymized_telemetry=False,
    )
)

def get_chroma_client() -> chromadb.PersistentClient:
    """Returns the initialized persistent ChromaDB client."""
    return chroma_client

def add_embeddings(
    collection_name: str,
    ids: list[str],
    embeddings: list[list[float]],
    documents: list[str],
    metadatas: list[dict]
) -> None:
    """
    Adds embeddings, documents, and metadata to a specific ChromaDB collection.
    If the collection does not exist, it will be created automatically.
    """
    client = get_chroma_client()
    # Get or create collection. Using get_or_create to ensure idempotency.
    collection = client.get_or_create_collection(name=collection_name)
    
    collection.add(
        ids=ids,
        embeddings=embeddings,
        documents=documents,
        metadatas=metadatas
    )

def delete_embeddings_by_document_id(
    collection_name: str,
    document_id: str
) -> None:
    """
    Deletes all embeddings and metadata associated with a specific document ID.
    If the collection does not exist, it fails silently to avoid unnecessary errors
    during cleanup operations.
    """
    client = get_chroma_client()
    try:
        collection = client.get_collection(name=collection_name)
    except Exception:
        # Collection doesn't exist, nothing to delete
        return
        
    collection.delete(
        where={"document_id": document_id}
    )

def search_embeddings(
    collection_name: str,
    query_embedding: list[float],
    limit: int = 5,
    where: dict = None
) -> list[dict]:
    """
    Searches the vector database for chunks similar to the provided query embedding.
    Returns a list of dictionaries containing the chunk ID, document content, metadata, and distance.
    """
    client = get_chroma_client()
    try:
        collection = client.get_collection(name=collection_name)
    except Exception:
        # Collection doesn't exist, meaning no documents have been indexed yet.
        return []
        
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=limit,
        where=where,
        include=["documents", "metadatas", "distances"]
    )
    
    # Chroma returns lists of lists because it supports querying multiple embeddings at once.
    # We only queried for one, so we take the first element from each top-level list.
    if not results["ids"] or not results["ids"][0]:
        return []
        
    formatted_results = []
    for i in range(len(results["ids"][0])):
        formatted_results.append({
            "id": results["ids"][0][i],
            "document": results["documents"][0][i] if results["documents"] else None,
            "metadata": results["metadatas"][0][i] if results["metadatas"] else {},
            "distance": results["distances"][0][i] if results["distances"] else None
        })
        
    return formatted_results
