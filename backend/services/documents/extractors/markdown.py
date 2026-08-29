import re
from typing import List
from backend.services.documents.extractors.base import BaseExtractor, ExtractedDocument, ExtractedPage
from backend.services.documents.extractors.text import decode_bytes

PAGE_CHAR_THRESHOLD = 2000

class MarkdownExtractor(BaseExtractor):
    """Format-agnostic Markdown (.md) document extractor with heading-based sectioning."""

    def extract(self, content: bytes, filename: str) -> ExtractedDocument:
        if not content:
            raise ValueError("Markdown document content cannot be empty.")

        text = decode_bytes(content).strip()
        if not text:
            return ExtractedDocument(
                title=filename,
                pages=[ExtractedPage(page_number=1, text="")],
                metadata={"format": "md", "char_count": 0, "page_count": 1}
            )

        # Detect document title from top-level H1 heading if present
        title = filename
        h1_match = re.search(r"^#\s+(.+)$", text, re.MULTILINE)
        if h1_match:
            title = h1_match.group(1).strip()

        # Split text into lines to identify heading boundaries
        lines = text.split("\n")
        pages_data: List[ExtractedPage] = []
        current_section_lines: List[str] = []
        current_char_count = 0
        in_code_block = False

        def flush_section():
            nonlocal current_section_lines, current_char_count
            if current_section_lines:
                section_text = "\n".join(current_section_lines).strip()
                if section_text:
                    pages_data.append(ExtractedPage(
                        page_number=len(pages_data) + 1,
                        text=section_text
                    ))
                current_section_lines = []
                current_char_count = 0

        for line in lines:
            stripped = line.strip()

            # Track fenced code blocks (``` or ~~~) so headings inside code are not split
            if stripped.startswith("```") or stripped.startswith("~~~"):
                in_code_block = not in_code_block

            # Major section boundary: Heading 1 or Heading 2 outside code blocks
            is_major_heading = not in_code_block and bool(re.match(r"^#{1,2}\s+", stripped))

            if is_major_heading and current_char_count > 200:
                flush_section()

            current_section_lines.append(line)
            current_char_count += len(line) + 1

            if current_char_count >= PAGE_CHAR_THRESHOLD and not in_code_block:
                flush_section()

        flush_section()

        if not pages_data:
            pages_data.append(ExtractedPage(page_number=1, text=text))

        return ExtractedDocument(
            title=title,
            pages=pages_data,
            metadata={
                "format": "md",
                "char_count": len(text),
                "file_size_bytes": len(content),
                "page_count": len(pages_data)
            }
        )
