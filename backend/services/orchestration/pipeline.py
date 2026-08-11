import logging
from sqlalchemy.orm import Session
from typing import Dict, Any, Optional

from backend.models.message import MessageRole
from backend.models.citation import Citation
from backend.services.chat.manager import add_message, get_chat_messages
from backend.services.orchestration.retrieval import retrieve_relevant_chunks
from backend.services.orchestration.prompt_builder import build_rag_prompt
from backend.providers.llm.gemini import generate_response
from backend.services.orchestration.parser import parse_llm_response

logger = logging.getLogger(__name__)

def process_chat_message(db: Session, chat_id: str, query: str) -> Dict[str, Any]:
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
        chunks = retrieve_relevant_chunks(query=query)
        
        # 4. Build Prompt
        prompt = build_rag_prompt(query=query, retrieved_chunks=chunks, conversation_history=history)
        
        # 5. Generate Response
        if prompt.is_empty_context:
            logger.info("No relevant context found. Bypassing LLM or sending empty context prompt.")
            # We can still call LLM if we want it to answer "I don't know", 
            # or just short-circuit. Let's call it so it outputs the system prompt's fallback.
            
        raw_response = generate_response(
            system_prompt=prompt.system_prompt,
            user_prompt=prompt.user_prompt
        )
        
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
        
        for citation_meta in citations_data:
            chunk_id = citation_meta.get("chunk_id")
            doc_id = citation_meta.get("document_id")
            if not chunk_id or not doc_id:
                continue
                
            # Verify chunk still exists in SQLite (it might have been deleted but left orphaned in ChromaDB)
            chunk_exists = db.query(Chunk).filter(Chunk.id == chunk_id).first()
            if not chunk_exists:
                logger.warning(f"Skipping citation for deleted chunk: {chunk_id}")
                continue
            
            citation = Citation(
                message_id=assistant_message.id,
                document_id=doc_id,
                page_number=citation_meta.get("page_number", 0),
                chunk_id=chunk_id
            )
            db.add(citation)
            
        db.commit()
        
        saved_citations = db.query(Citation).filter(Citation.message_id == assistant_message.id).all()
        
        return {
            "answer": answer_text,
            "citations": saved_citations,
            "message_id": assistant_message.id
        }
        
    except Exception as e:
        db.rollback()
        logger.error(f"Error processing chat message: {e}")
        raise e
