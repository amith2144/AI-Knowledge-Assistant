import logging
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import desc

from backend.models.chat import Chat
from backend.models.message import Message, MessageRole

logger = logging.getLogger(__name__)

def create_chat(db: Session, initial_message: str) -> Chat:
    """
    Creates a new chat session. The title is derived deterministically from the 
    first user message to avoid extra LLM calls.
    """
    # Deterministic title derivation (first 50 characters)
    title = initial_message[:50].strip()
    if len(initial_message) > 50:
        title += "..."
        
    chat = Chat(title=title)
    db.add(chat)
    db.commit()
    db.refresh(chat)
    logger.info(f"Created new chat session: {chat.id}")
    return chat

def get_chats(db: Session, limit: int = 50, offset: int = 0) -> List[Chat]:
    """
    Retrieves a paginated list of chat sessions, ordered by most recently updated.
    """
    return db.query(Chat).order_by(desc(Chat.updated_at)).offset(offset).limit(limit).all()

def get_chat(db: Session, chat_id: str) -> Optional[Chat]:
    """
    Retrieves a single chat session by ID.
    """
    return db.query(Chat).filter(Chat.id == chat_id).first()

def get_chat_messages(db: Session, chat_id: str, limit: Optional[int] = None, offset: int = 0) -> List[Message]:
    """
    Retrieves messages for a specific chat session, ordered chronologically (oldest first).
    The database layer provides retrieval primitives; token limits and sliding windows 
    should be enforced by the orchestration layer.
    """
    query = db.query(Message).filter(Message.chat_id == chat_id).order_by(Message.timestamp.asc()).offset(offset)
    if limit is not None:
        query = query.limit(limit)
    return query.all()

def add_message(db: Session, chat_id: str, role: MessageRole, content: str, commit: bool = True) -> Message:
    """
    Adds a new message to a chat session. This function only persists the message.
    Citation parsing and linking for assistant messages should be handled by the 
    orchestration layer. When doing so, pass commit=False and commit the transaction there.
    """
    message = Message(
        chat_id=chat_id,
        role=role.value if isinstance(role, MessageRole) else role,
        content=content
    )
    db.add(message)
    
    # Also update the chat's updated_at timestamp
    chat = db.query(Chat).filter(Chat.id == chat_id).first()
    if chat:
        # We don't manually update updated_at because the model has onupdate=func.now()
        # but we need to trigger an update to the Chat object to activate the onupdate trigger.
        # However, just adding a message doesn't trigger the Chat's onupdate by default unless
        # we touch a field on the Chat object.
        chat.title = chat.title 
        
    if commit:
        db.commit()
        db.refresh(message)
    else:
        db.flush()
        
    return message

def delete_chat(db: Session, chat_id: str) -> bool:
    """
    Deletes a chat session. Note that cascading deletes (configured on the model)
    will automatically remove all associated messages and citations.
    """
    chat = db.query(Chat).filter(Chat.id == chat_id).first()
    if not chat:
        return False
        
    db.delete(chat)
    db.commit()
    logger.info(f"Deleted chat session: {chat_id}")
    return True
