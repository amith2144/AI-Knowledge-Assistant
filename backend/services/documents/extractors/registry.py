import os
from typing import Dict, Type
from backend.services.documents.extractors.base import BaseExtractor, ExtractedDocument
from backend.services.documents.extractors.pdf import PDFExtractor
from backend.services.documents.extractors.docx import DocxExtractor
from backend.services.documents.extractors.text import TextExtractor
from backend.services.documents.extractors.markdown import MarkdownExtractor
from backend.services.documents.extractors.csv import CsvExtractor

EXTRACTOR_MAP: Dict[str, Type[BaseExtractor]] = {
    "pdf": PDFExtractor,
    "docx": DocxExtractor,
    "txt": TextExtractor,
    "text": TextExtractor,
    "md": MarkdownExtractor,
    "markdown": MarkdownExtractor,
    "csv": CsvExtractor,
}

def register_extractor(extension: str, extractor_cls: Type[BaseExtractor]) -> None:
    """Dynamically register a new format extractor."""
    clean_ext = extension.lower().lstrip(".")
    EXTRACTOR_MAP[clean_ext] = extractor_cls

def get_extractor(file_type_or_filename: str) -> BaseExtractor:
    """
    Retrieves the appropriate extractor instance for the given file extension or filename.
    """
    ext = os.path.splitext(file_type_or_filename)[1].lower().lstrip(".")
    if not ext:
        ext = file_type_or_filename.lower().lstrip(".")
        
    extractor_cls = EXTRACTOR_MAP.get(ext)
    if not extractor_cls:
        supported = ", ".join(EXTRACTOR_MAP.keys())
        raise ValueError(f"Unsupported document format '{ext}'. Supported formats: {supported}")
        
    return extractor_cls()

def extract_document_content(content: bytes, filename: str, file_type: str = "") -> ExtractedDocument:
    """
    Main entry point for extracting text and metadata from any supported document format.
    """
    target_type = file_type or filename
    extractor = get_extractor(target_type)
    extracted_doc = extractor.extract(content=content, filename=filename)
    
    # Strip NUL bytes to prevent PostgreSQL DataError
    for page in extracted_doc.pages:
        if page.text:
            page.text = page.text.replace("\x00", "")
            
    return extracted_doc
