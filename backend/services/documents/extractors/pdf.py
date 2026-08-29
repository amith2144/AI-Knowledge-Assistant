import pymupdf
from typing import List
from backend.services.documents.extractors.base import BaseExtractor, ExtractedDocument, ExtractedPage

class PDFExtractor(BaseExtractor):
    """Format-agnostic PDF extractor wrapping PyMuPDF for in-memory byte streams."""

    def extract(self, content: bytes, filename: str) -> ExtractedDocument:
        if not content:
            raise ValueError("PDF content cannot be empty.")

        pages_data: List[ExtractedPage] = []
        doc = None
        try:
            doc = pymupdf.open(stream=content, filetype="pdf")
            
            for page_num in range(len(doc)):
                page = doc.load_page(page_num)
                text = page.get_text().strip()
                
                # 1-based indexing for citations
                pages_data.append(ExtractedPage(
                    page_number=page_num + 1,
                    text=text
                ))
                
            metadata = doc.metadata or {}
            title = metadata.get("title") or filename
            
            return ExtractedDocument(
                title=title,
                pages=pages_data,
                metadata={
                    "format": "pdf",
                    "author": metadata.get("author", ""),
                    "page_count": len(pages_data),
                    "file_size_bytes": len(content)
                }
            )
        except Exception as e:
            raise RuntimeError(f"Failed to extract text from PDF '{filename}': {str(e)}") from e
        finally:
            if doc:
                doc.close()
