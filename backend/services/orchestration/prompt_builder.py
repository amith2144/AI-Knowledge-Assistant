import logging
from typing import List, Dict, Any, Optional
from pydantic import BaseModel

logger = logging.getLogger(__name__)

class Prompt(BaseModel):
    system_prompt: str
    user_prompt: str
    citations: List[Dict[str, Any]]
    
    @property
    def is_empty_context(self) -> bool:
        return len(self.citations) == 0


def validate_context(chunks: List[Dict[str, Any]], max_chars: int = 120000) -> List[Dict[str, Any]]:
    """
    Validates retrieved chunks by deduplicating, removing empty texts, 
    and enforcing a maximum context size heuristic.
    """
    validated = []
    seen_texts = set()
    current_chars = 0
    
    for chunk in chunks:
        text = chunk.get("chunk_text", "").strip()
        if not text:
            continue
            
        # Very simple deduplication based on exact text
        if text in seen_texts:
            continue
            
        # Enforce max context size
        if current_chars + len(text) > max_chars:
            logger.warning(f"Context size limit reached ({max_chars} chars). Truncating remaining chunks.")
            break
            
        seen_texts.add(text)
        validated.append(chunk)
        current_chars += len(text)
        
    return validated


def format_history_window(messages: List[Any], max_chars: int = 4000) -> str:
    """
    Formats past conversation messages into a string, applying a simple character-based 
    sliding window to keep the prompt size manageable. It processes messages from 
    newest to oldest to ensure the most recent context is always included.
    """
    if not messages:
        return ""
        
    formatted_messages = []
    current_chars = 0
    
    # Process from newest to oldest
    for msg in reversed(messages):
        # We assume msg has 'role' and 'content' attributes
        role_str = str(msg.role).upper().replace("MESSAGEROLE.", "") if hasattr(msg, "role") else "USER"
        content = msg.content if hasattr(msg, "content") else ""
        
        block = f"{role_str}:\n{content}\n"
        
        if current_chars + len(block) > max_chars:
            logger.debug(f"History window limit reached ({max_chars} chars). Truncating older messages.")
            break
            
        formatted_messages.append(block)
        current_chars += len(block)
        
    # Reverse back to chronological order
    formatted_messages.reverse()
    return "\n".join(formatted_messages).strip()


def build_rag_prompt(query: str, retrieved_chunks: List[Dict[str, Any]], conversation_history: Optional[List[Any]] = None) -> Prompt:
    """
    Constructs the system and user prompts using validated chunks and conversation history.
    If no valid chunks remain, it still returns a Prompt object, but `is_empty_context` will be True.
    """
    validated_chunks = validate_context(retrieved_chunks)
    
    # Base system instructions
    system_prompt = (
        "You are an AI Knowledge Assistant.\n"
        "Use the provided context as the primary source of truth. "
        "If the answer is not contained in the context, clearly state that the uploaded documents do not contain the answer. "
        "Do not invent information from the documents.\n\n"
        "Whenever you use information from a context block, cite it using its bracketed number, e.g., [1] or [2]."
    )
    
    # Format history
    history_str = format_history_window(conversation_history or [])
    history_section = f"PREVIOUS CONVERSATION HISTORY\n\n{history_str}\n\n----------------------\n\n" if history_str else ""
    
    if not validated_chunks:
        # We still return a Prompt object so the caller can check `is_empty_context` and short-circuit.
        return Prompt(
            system_prompt=system_prompt,
            user_prompt=f"{history_section}QUESTION\n{query}\n",
            citations=[]
        )
        
    # Build structured context string
    context_blocks = []
    citations = []
    
    for i, chunk in enumerate(validated_chunks, start=1):
        filename = chunk.get("filename", "Unknown")
        page = chunk.get("page_number", 0)
        text = chunk.get("chunk_text", "")
        
        block = (
            f"[{i}]\n"
            f"File: {filename}\n"
            f"Page: {page}\n"
            f"Text:\n{text}"
        )
        context_blocks.append(block)
        
        # Save citation metadata for later extraction
        citations.append({
            "citation_index": i,
            "filename": filename,
            "page_number": page,
            "document_id": chunk.get("document_id"),
            "chunk_id": chunk.get("chunk_id")
        })
        
    context_string = "\n\n----------------------\n\n".join(context_blocks)
    
    user_prompt = (
        f"{history_section}"
        "CONTEXT\n\n"
        f"{context_string}\n\n"
        "----------------------\n\n"
        "CURRENT QUESTION\n\n"
        f"{query}"
    )
    
    return Prompt(
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        citations=citations
    )
