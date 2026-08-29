import io
import docx
from docx.text.paragraph import Paragraph
from docx.table import Table
from typing import List
from backend.services.documents.extractors.base import BaseExtractor, ExtractedDocument, ExtractedPage

PAGE_CHAR_THRESHOLD = 2000 # Batch size when no explicit headings are present

class DocxExtractor(BaseExtractor):
    """Format-agnostic Microsoft Word (.docx) text and table extractor."""

    def extract(self, content: bytes, filename: str) -> ExtractedDocument:
        if not content:
            raise ValueError("DOCX content cannot be empty.")

        try:
            doc = docx.Document(io.BytesIO(content))
        except Exception as e:
            raise RuntimeError(f"Failed to parse DOCX document '{filename}': {str(e)}") from e

        pages_data: List[ExtractedPage] = []
        current_page_text: List[str] = []
        current_char_count = 0

        def flush_page():
            nonlocal current_page_text, current_char_count
            if current_page_text:
                page_text = "\n\n".join(current_page_text).strip()
                if page_text:
                    pages_data.append(ExtractedPage(
                        page_number=len(pages_data) + 1,
                        text=page_text
                    ))
                current_page_text = []
                current_char_count = 0

        # Traverse body elements in sequential order to preserve paragraph and table interleaving
        for element in doc.element.body:
            if element.tag.endswith('p'):
                p = Paragraph(element, doc)
                text = p.text.strip()
                if not text:
                    continue

                style_name = p.style.name.lower() if p.style and p.style.name else ""
                is_major_heading = any(style_name.startswith(h) for h in ["heading 1", "heading 2", "title"])

                # If we encounter a major heading and already have content accumulated, start a new logical section/page
                if is_major_heading and current_char_count > 200:
                    flush_page()

                current_page_text.append(text)
                current_char_count += len(text)

                if current_char_count >= PAGE_CHAR_THRESHOLD:
                    flush_page()

            elif element.tag.endswith('tbl'):
                table = Table(element, doc)
                table_md = self._format_table_as_markdown(table)
                if table_md:
                    current_page_text.append(table_md)
                    current_char_count += len(table_md)

                    if current_char_count >= PAGE_CHAR_THRESHOLD:
                        flush_page()

        # Flush any remaining content
        flush_page()

        # Fallback if document had no text
        if not pages_data:
            pages_data.append(ExtractedPage(page_number=1, text=""))

        # Metadata extraction
        metadata = {
            "format": "docx",
            "file_size_bytes": len(content),
            "page_count": len(pages_data)
        }
        title = filename
        try:
            core_props = doc.core_properties
            if core_props.title:
                title = core_props.title
            if core_props.author:
                metadata["author"] = core_props.author
        except Exception:
            pass

        return ExtractedDocument(
            title=title,
            pages=pages_data,
            metadata=metadata
        )

    def _format_table_as_markdown(self, table: Table) -> str:
        """Converts a python-docx Table object into a clean Markdown table format."""
        if not table.rows:
            return ""

        rows_data = []
        for row in table.rows:
            row_cells = [cell.text.replace("\n", " ").strip() for cell in row.cells]
            # Skip rows where all cells are empty
            if any(row_cells):
                rows_data.append(row_cells)

        if not rows_data:
            return ""

        # Normalize number of columns
        max_cols = max(len(r) for r in rows_data)
        normalized_rows = [r + [""] * (max_cols - len(r)) for r in rows_data]

        header = normalized_rows[0]
        md_lines = ["| " + " | ".join(header) + " |"]
        md_lines.append("| " + " | ".join(["---"] * max_cols) + " |")

        for row in normalized_rows[1:]:
            md_lines.append("| " + " | ".join(row) + " |")

        return "\n".join(md_lines)
