from typing import List, Dict, Any
from langchain_text_splitters import RecursiveCharacterTextSplitter

def chunk_document(pages_data: List[Dict[str, Any]], chunk_size: int = 1000, chunk_overlap: int = 200) -> List[Dict[str, Any]]:
    """
    Chunks extracted document text while preserving metadata like page numbers.
    
    Args:
        pages_data: List of dictionaries containing 'text' and 'page_number' keys.
        chunk_size: Maximum chunk size (typically characters).
        chunk_overlap: Overlap between consecutive chunks.
        
    Returns:
        List of chunk dictionaries with 'text', 'page_number', and 'chunk_index' keys.
    """
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n\n", "\n", " ", ""]
    )
    
    all_chunks = []
    
    for page in pages_data:
        page_num = page.get("page_number", 1)
        page_text = page.get("text", "")
        
        if not page_text.strip():
            continue
            
        # Split text into chunks
        chunks = text_splitter.split_text(page_text)
        
        # Add metadata to each chunk
        for i, chunk in enumerate(chunks):
            all_chunks.append({
                "text": chunk,
                "page_number": page_num,
                "chunk_index": i  # index within the page
            })
            
    return all_chunks
