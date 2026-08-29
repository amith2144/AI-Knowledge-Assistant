from typing import List
from backend.services.documents.extractors.base import BaseExtractor, ExtractedDocument, ExtractedPage

PAGE_CHAR_THRESHOLD = 2000 # Target character batch size per logical page

def decode_bytes(content: bytes) -> str:
    """Robustly decodes byte content with encoding fallbacks."""
    for enc in ("utf-8", "utf-8-sig", "cp1252", "latin-1"):
        try:
            return content.decode(enc)
        except (UnicodeDecodeError, LookupError):
            continue
    return content.decode("utf-8", errors="replace")

class TextExtractor(BaseExtractor):
    """Format-agnostic plain text (.txt) document extractor."""

    def extract(self, content: bytes, filename: str) -> ExtractedDocument:
        if not content:
            raise ValueError("Text document content cannot be empty.")

        text = decode_bytes(content).strip()
        if not text:
            return ExtractedDocument(
                title=filename,
                pages=[ExtractedPage(page_number=1, text="")],
                metadata={"format": "txt", "char_count": 0, "page_count": 1}
            )

        # Split into paragraphs by double newlines
        paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
        if not paragraphs:
            paragraphs = [p.strip() for p in text.split("\n") if p.strip()]

        pages_data: List[ExtractedPage] = []
        current_page_paragraphs: List[str] = []
        current_char_count = 0

        for p in paragraphs:
            current_page_paragraphs.append(p)
            current_char_count += len(p)

            if current_char_count >= PAGE_CHAR_THRESHOLD:
                pages_data.append(ExtractedPage(
                    page_number=len(pages_data) + 1,
                    text="\n\n".join(current_page_paragraphs).strip()
                ))
                current_page_paragraphs = []
                current_char_count = 0

        if current_page_paragraphs:
            pages_data.append(ExtractedPage(
                page_number=len(pages_data) + 1,
                text="\n\n".join(current_page_paragraphs).strip()
            ))

        return ExtractedDocument(
            title=filename,
            pages=pages_data,
            metadata={
                "format": "txt",
                "char_count": len(text),
                "file_size_bytes": len(content),
                "page_count": len(pages_data)
            }
        )
