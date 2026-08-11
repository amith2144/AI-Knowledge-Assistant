from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
import logging

from backend.database.session import get_db
from backend.schemas.chat import ChatRequest, ChatResponse, ChatListResponse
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
        pipeline_result = process_chat_message(db=db, chat_id=chat_id, query=request.query)
    except Exception as e:
        logger.error(f"Chat pipeline failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate chat response")
        
    return {
        "answer": pipeline_result["answer"],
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
        "items": chats,
        "total_count": total_count,
        "limit": limit,
        "offset": offset
    }
