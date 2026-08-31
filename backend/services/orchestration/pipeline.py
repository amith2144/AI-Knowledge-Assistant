import logging
from sqlalchemy.orm import Session
from typing import Dict, Any, Optional

from backend.models.message import MessageRole
from backend.models.citation import Citation
from backend.models.document import Document
from backend.models.chunk import Chunk
from backend.services.chat.manager import add_message, get_chat_messages
from backend.services.orchestration.retrieval import retrieve_relevant_chunks
from backend.services.orchestration.prompt_builder import build_rag_prompt
from backend.providers.llm.gemini import generate_response
from backend.services.orchestration.parser import parse_llm_response

logger = logging.getLogger(__name__)

def process_chat_message(db: Session, chat_id: str, query: str, collection_id: Optional[str] = None, tags: Optional[list] = None) -> Dict[str, Any]:
    """
    Main orchestration pipeline for processing a user's chat message.
    1. Retrieves conversation history.
    2. Saves the user's message.
    3. Retrieves relevant chunks.
    4. Builds the contextual prompt with history.
    5. Calls the LLM.
    6. Parses citations.
    7. Atomically saves the assistant's message and Citation records.
    """
    try:
        # 1. Retrieve history BEFORE adding the new user query 
        # (so the query only appears in the CURRENT QUESTION block)
        history = get_chat_messages(db, chat_id=chat_id)
        
        # 2. Save User Message
        add_message(db=db, chat_id=chat_id, role=MessageRole.USER, content=query, commit=True)
        
        # 3. Retrieve relevant chunks
        chunks = retrieve_relevant_chunks(query=query, collection_id=collection_id, tags=tags, db=db)
        
        # 4. Build Prompt
        prompt = build_rag_prompt(query=query, retrieved_chunks=chunks, conversation_history=history)
        
        # 5. Generate Response with Graceful Error Handling
        try:
            raw_response = generate_response(
                system_prompt=prompt.system_prompt,
                user_prompt=prompt.user_prompt
            )
        except Exception as api_err:
            err_msg = str(api_err)
            logger.error(f"Gemini API generation failed: {err_msg}")
            if "429" in err_msg or "RESOURCE_EXHAUSTED" in err_msg:
                raw_response = (
                    "⚠️ **Google Gemini API Free Tier Limit Exceeded**\n\n"
                    "Your current Gemini API Key has reached Google's free-tier quota limit (e.g. 20 requests/day or 15 RPM).\n\n"
                    "**How to fix:**\n"
                    "- Wait a few minutes or hours for Google's quota to reset.\n"
                    "- Or generate a new free API key at [Google AI Studio](https://aistudio.google.com/) and paste it in your `.env` file (`GEMINI_API_KEY=...`)."
                )
            elif "504" in err_msg or "DEADLINE_EXCEEDED" in err_msg or "timed out" in err_msg:
                raw_response = (
                    "⚠️ **Gemini API Request Timed Out**\n\n"
                    "Google's servers experienced a temporary delay processing this prompt.\n\n"
                    "**How to fix:** Please try asking your question again."
                )
            else:
                raw_response = f"⚠️ Unable to generate response from Gemini: {err_msg}"
        
        # 6. Parse response for citations
        parsed = parse_llm_response(raw_response, prompt)
        answer_text = parsed.get("answer", "")
        citations_data = parsed.get("citations", [])
        
        # 7. Save Assistant Message + Citations atomically
        assistant_message = add_message(
            db=db, 
            chat_id=chat_id, 
            role=MessageRole.ASSISTANT, 
            content=answer_text, 
            commit=False
        )
        
        from backend.models.chunk import Chunk
        
        response_citations = []
        for index, citation_meta in enumerate(citations_data, start=1):
            chunk_id = citation_meta.get("chunk_id")
            doc_id = citation_meta.get("document_id")
            
            if not chunk_id or not doc_id:
                continue
                
            chunk_exists = db.query(Chunk).filter(Chunk.id == chunk_id).first()
            if not chunk_exists:
                logger.warning(f"Skipping citation for deleted chunk: {chunk_id}")
                continue
            
            doc_exists = db.query(Document).filter(Document.id == doc_id).first()
            
            citation = Citation(
                message_id=assistant_message.id,
                document_id=doc_id,
                page_number=citation_meta.get("page_number", 0),
                chunk_id=chunk_id
            )
            db.add(citation)
            db.flush()  # to get citation.id
            
            response_citations.append({
                "id": citation.id,
                "document_id": doc_id,
                "page_number": citation.page_number,
                "chunk_id": chunk_id,
                "citation_number": index,
                "document_filename": doc_exists.original_filename if doc_exists else "Unknown",
                "chunk_text": chunk_exists.content
            })
            
        db.commit()
        
        return {
            "answer": answer_text,
            "citations": response_citations,
            "message_id": assistant_message.id
        }
        
    except Exception as e:
        db.rollback()
        logger.error(f"Error processing chat message: {e}")
        raise e
