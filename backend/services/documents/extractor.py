import fitz  # PyMuPDF
from typing import List, Dict, Any
import os

def extract_text_from_pdf(file_path: str) -> List[Dict[str, Any]]:
    """
    Extracts text from a PDF file page by page.
    
    Returns a list of dictionaries, where each dictionary represents a page:
    [
        {
            "page_number": 1,
            "text": "Extracted text for page 1..."
        },
        ...
    ]
    """
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"PDF file not found at {file_path}")
        
    pages_data = []
    
    try:
        # Open the PDF document
        doc = fitz.open(file_path)
        
        # Iterate over all pages
        for page_num in range(len(doc)):
            page = doc.load_page(page_num)
            text = page.get_text()
            
            # Use 1-based indexing for page numbers (more intuitive for citations)
            pages_data.append({
                "page_number": page_num + 1,
                "text": text
            })
            
    except Exception as e:
        raise Exception(f"Failed to extract text from PDF: {str(e)}")
    finally:
        if 'doc' in locals():
            doc.close()
            
    return pages_data
