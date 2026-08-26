from typing import List, Dict, Any
from langchain_text_splitters import RecursiveCharacterTextSplitter

def chunk_document(pages_data: List[Dict[str, Any]], chunk_size: int = 1000, chunk_overlap: int = 200) -> List[Dict[str, Any]]:
    """
    Chunks extracted document text while preserving metadata like page numbers.
    Assigns a unique global chunk_index across the entire document.
    """
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n\n", "\n", " ", ""]
    )
    
    all_chunks = []
    global_chunk_idx = 0
    
    for page in pages_data:
        page_num = page.get("page_number", 1)
        page_text = page.get("text", "")
        
        if not page_text.strip():
            continue
            
        # Split text into chunks
        chunks = text_splitter.split_text(page_text)
        
        # Add metadata to each chunk with unique global chunk_index
        for i, chunk in enumerate(chunks):
            all_chunks.append({
                "text": chunk,
                "page_number": page_num,
                "chunk_index": global_chunk_idx
            })
            global_chunk_idx += 1
            
    return all_chunks
