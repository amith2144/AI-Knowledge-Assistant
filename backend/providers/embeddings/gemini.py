import os
import logging
from google import genai
from google.genai import types
from typing import List
from backend.config.settings import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# Configure the Gemini API with the API key
api_key = settings.gemini_api_key
if not api_key:
    logger.warning("Warning: GEMINI_API_KEY not found in settings.")

# Initialize the client
client = genai.Client(api_key=api_key) if api_key else None

def generate_embeddings(texts: List[str], model: str = "gemini-embedding-2") -> List[List[float]]:
    """
    Generates embeddings for a list of text strings using the Gemini API.
    Uses 'gemini-embedding-2' (the official supported embedding model in google.genai SDK).
    """
    if not texts or not client:
        return []
        
    try:
        config = types.EmbedContentConfig(
            task_type="RETRIEVAL_DOCUMENT"
        )
        contents = [types.Content(parts=[types.Part.from_text(text=text)]) for text in texts]
        
        result = client.models.embed_content(
            model=model,
            contents=contents,
            config=config
        )
        embeddings = [emb.values for emb in result.embeddings]
        return embeddings
    except Exception as e:
        raise Exception(f"Failed to generate Gemini embeddings: {str(e)}")
