from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
import logging

from backend.database.session import get_db
from backend.schemas.chat import ChatRequest, ChatResponse, ChatListResponse, ChatDetailResponse
from backend.services.chat.manager import create_chat, get_chats
from backend.models.chat import Chat
from backend.services.orchestration.pipeline import process_chat_message

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chat", tags=["Chat"])

@router.post("", response_model=ChatResponse)
def handle_chat_message(
    request: ChatRequest,
    db: Session = Depends(get_db)
):
    """
    Accepts a user query, optionally bound to an existing chat_id.
    If no chat_id is provided, a new chat session is created.
    Runs the AI orchestration pipeline to generate a contextual response with citations.
    """
    chat_id = request.chat_id
    
    if not chat_id:
        chat = create_chat(db, request.query)
        chat_id = chat.id
        
    try:
        pipeline_result = process_chat_message(
            db=db, 
            chat_id=chat_id, 
            query=request.query, 
            collection_id=request.collection_id,
            tags=request.tags
        )
    except Exception as e:
        logger.error(f"Chat pipeline failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate chat response")
        
    # Normalize citations in the immediate response as well
    import re
    content_text = pipeline_result["answer"]
    if pipeline_result["citations"]:
        used_indexes = sorted({int(idx) for idx in set(re.findall(r"\[(\d+)\]", content_text))})
        mapping = {old: new for new, old in enumerate(used_indexes, start=1)}
        
        def replacer(match):
            old_val = int(match.group(1))
            return f"[{mapping.get(old_val, old_val)}]"
            
        content_text = re.sub(r"\[(\d+)\]", replacer, content_text)
        
    return {
        "answer": content_text,
        "citations": pipeline_result["citations"],
        "message_id": pipeline_result["message_id"],
        "chat_id": chat_id
    }

@router.get("/history", response_model=ChatListResponse)
def get_chat_history(
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    """
    Retrieves a paginated list of all past chat sessions, ordered by most recent first.
    """
    total_count = db.query(Chat).count()
    chats = get_chats(db=db, limit=limit, offset=offset)
    
    return {
        "sessions": chats,
        "total": total_count,
        "limit": limit,
        "offset": offset
    }

@router.get("/{chat_id}", response_model=ChatDetailResponse)
def get_single_chat(chat_id: str, db: Session = Depends(get_db)):
    chat = db.query(Chat).filter(Chat.id == chat_id).first()
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
        
    from backend.models.message import Message
    messages = db.query(Message).filter(Message.chat_id == chat_id).order_by(Message.timestamp.asc()).all()
    
    # We need to construct citations for each message
    from backend.models.citation import Citation
    from backend.models.document import Document
    from backend.models.chunk import Chunk
    
    formatted_messages = []
    for msg in messages:
        citations = db.query(Citation).filter(Citation.message_id == msg.id).all()
        formatted_citations = []
        for index, c in enumerate(citations, start=1):
            doc = db.query(Document).filter(Document.id == c.document_id).first()
            chunk = db.query(Chunk).filter(Chunk.id == c.chunk_id).first()
            formatted_citations.append({
                "id": c.id,
                "document_id": c.document_id,
                "page_number": c.page_number,
                "chunk_id": c.chunk_id,
                "citation_number": index,
                "document_filename": doc.original_filename if doc else "Unknown",
                "chunk_text": chunk.content if chunk else ""
            })
            
        # Dynamically normalize citations in the text to match the 1..N sequence
        import re
        content_text = msg.content
        if formatted_citations:
            # Find all unique bracketed numbers
            used_indexes = sorted({int(idx) for idx in set(re.findall(r"\[(\d+)\]", content_text))})
            mapping = {old: new for new, old in enumerate(used_indexes, start=1)}
            
            def replacer(match):
                old_val = int(match.group(1))
                return f"[{mapping.get(old_val, old_val)}]"
                
            content_text = re.sub(r"\[(\d+)\]", replacer, content_text)
            
        formatted_messages.append({
            "id": msg.id,
            "role": msg.role.lower(),
            "content": content_text,
            "created_at": msg.timestamp,
            "citations": formatted_citations
        })
        
    return {
        "id": chat.id,
        "title": chat.title,
        "created_at": chat.created_at,
        "updated_at": chat.updated_at,
        "messages": formatted_messages
    }

from pydantic import BaseModel

class ChatTitleUpdate(BaseModel):
    title: str

@router.patch("/{chat_id}/title")
def rename_chat_session(chat_id: str, payload: ChatTitleUpdate, db: Session = Depends(get_db)):
    """
    Renames a chat session.
    """
    chat = db.query(Chat).filter(Chat.id == chat_id).first()
    if not chat:
        raise HTTPException(status_code=404, detail="Chat session not found")
        
    chat.title = payload.title.strip() or "Untitled Chat"
    db.commit()
    db.refresh(chat)
    return {"id": chat.id, "title": chat.title}

@router.delete("/{chat_id}", status_code=204)
def delete_chat_session(chat_id: str, db: Session = Depends(get_db)):
    """
    Deletes a chat session and all associated messages and citations via CASCADE.
    """
    chat = db.query(Chat).filter(Chat.id == chat_id).first()
    if not chat:
        raise HTTPException(status_code=404, detail="Chat session not found")
        
    db.delete(chat)
    db.commit()
    return None
