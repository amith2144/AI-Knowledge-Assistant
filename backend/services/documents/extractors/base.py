from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import List, Dict, Any

@dataclass
class ExtractedPage:
    """Represents an extracted section or page of text with a 1-based index."""
    page_number: int
    text: str

@dataclass
class ExtractedDocument:
    """Standardized document representation returned by all format extractors."""
    title: str
    pages: List[ExtractedPage]
    metadata: Dict[str, Any] = field(default_factory=dict)

    @property
    def total_pages(self) -> int:
        return len(self.pages)

    @property
    def full_text(self) -> str:
        return "\n\n".join(p.text for p in self.pages)

class BaseExtractor(ABC):
    """Abstract Base Class for all document format extractors."""

    @abstractmethod
    def extract(self, content: bytes, filename: str) -> ExtractedDocument:
        """
        Extract text from file bytes and return a normalized ExtractedDocument.
        
        Args:
            content: Raw file bytes.
            filename: Original file name (useful for title detection and metadata).
            
        Returns:
            ExtractedDocument containing normalized page/section data.
        """
        pass
