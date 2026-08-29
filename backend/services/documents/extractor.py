import os
from typing import List, Dict, Any
from backend.services.documents.extractors import extract_document_content

def extract_text_from_pdf(file_path: str) -> List[Dict[str, Any]]:
    """
    Backward-compatible wrapper for extracting text from a PDF file page by page.
    Reads file bytes and delegates to the format-agnostic PDFExtractor.
    """
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"PDF file not found at {file_path}")
        
    with open(file_path, "rb") as f:
        content = f.read()

    filename = os.path.basename(file_path)
    extracted_doc = extract_document_content(content=content, filename=filename, file_type="pdf")
    
    return [
        {
            "page_number": page.page_number,
            "text": page.text
        }
        for page in extracted_doc.pages
    ]
