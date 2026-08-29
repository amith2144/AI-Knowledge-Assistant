import csv
import io
from typing import List
from backend.services.documents.extractors.base import BaseExtractor, ExtractedDocument, ExtractedPage
from backend.services.documents.extractors.text import decode_bytes

ROWS_PER_PAGE_TARGET = 30
PAGE_CHAR_THRESHOLD = 2000

class CsvExtractor(BaseExtractor):
    """Format-agnostic CSV (Tabular data) extractor with delimiter auto-detection and key-value serialization."""

    def extract(self, content: bytes, filename: str) -> ExtractedDocument:
        if not content:
            raise ValueError("CSV document content cannot be empty.")

        text = decode_bytes(content).strip()
        if not text:
            return ExtractedDocument(
                title=filename,
                pages=[ExtractedPage(page_number=1, text="")],
                metadata={"format": "csv", "total_rows": 0, "page_count": 1}
            )

        # 1. Delimiter Sniffing
        sample = text[:4096]
        try:
            dialect = csv.Sniffer().sniff(sample, delimiters=[',', '\t', ';', '|'])
            delimiter = dialect.delimiter
        except Exception:
            delimiter = ','

        # 2. Parse Rows
        reader = csv.reader(io.StringIO(text), delimiter=delimiter)
        raw_rows = [row for row in reader if any(cell.strip() for cell in row)]

        if not raw_rows:
            return ExtractedDocument(
                title=filename,
                pages=[ExtractedPage(page_number=1, text="")],
                metadata={"format": "csv", "total_rows": 0, "page_count": 1}
            )

        headers = [h.strip() or f"Column_{i+1}" for i, h in enumerate(raw_rows[0])]
        data_rows = raw_rows[1:]

        if not data_rows:
            header_summary = f"Table Columns: {', '.join(headers)}"
            return ExtractedDocument(
                title=filename,
                pages=[ExtractedPage(page_number=1, text=header_summary)],
                metadata={
                    "format": "csv",
                    "total_rows": 0,
                    "total_columns": len(headers),
                    "headers": headers,
                    "delimiter": delimiter,
                    "page_count": 1
                }
            )

        # 3. Serialize Rows into Key-Value Blocks & Batch into Pages
        pages_data: List[ExtractedPage] = []
        current_page_entries: List[str] = []
        current_char_count = 0
        current_row_count = 0

        # Prepend table schema context
        table_context = f"Document: {filename} | Columns: {', '.join(headers)}"

        def flush_page():
            nonlocal current_page_entries, current_char_count, current_row_count
            if current_page_entries:
                page_header = f"--- [{filename} | Rows {start_row_in_page} to {end_row_in_page} of {len(data_rows)}] ---"
                page_body = "\n\n".join(current_page_entries)
                full_page_text = f"{page_header}\n{page_body}"

                pages_data.append(ExtractedPage(
                    page_number=len(pages_data) + 1,
                    text=full_page_text
                ))
                current_page_entries = []
                current_char_count = 0
                current_row_count = 0

        start_row_in_page = 1
        end_row_in_page = 1

        for row_idx, row in enumerate(data_rows, start=1):
            if current_row_count == 0:
                start_row_in_page = row_idx

            end_row_in_page = row_idx

            # Build key-value representation for the row
            row_items = []
            for col_idx, header in enumerate(headers):
                val = row[col_idx].strip() if col_idx < len(row) else ""
                row_items.append(f"{header}: {val}")

            row_text = f"[Row {row_idx}]\n" + "\n".join(row_items)
            current_page_entries.append(row_text)
            current_char_count += len(row_text)
            current_row_count += 1

            if current_row_count >= ROWS_PER_PAGE_TARGET or current_char_count >= PAGE_CHAR_THRESHOLD:
                flush_page()

        flush_page()

        return ExtractedDocument(
            title=filename,
            pages=pages_data,
            metadata={
                "format": "csv",
                "total_rows": len(data_rows),
                "total_columns": len(headers),
                "headers": headers,
                "delimiter": delimiter,
                "file_size_bytes": len(content),
                "page_count": len(pages_data)
            }
        )
