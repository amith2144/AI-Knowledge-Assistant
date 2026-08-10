import os
from google import genai
from google.genai import types
from typing import List
from backend.config.settings import get_settings

settings = get_settings()

# Configure the Gemini API with the API key
api_key = settings.gemini_api_key
if not api_key:
    print("Warning: GEMINI_API_KEY not found in settings.")

# Initialize the client
client = genai.Client(api_key=api_key) if api_key else None

def generate_embeddings(texts: List[str], model: str = "gemini-embedding-2") -> List[List[float]]:
    """
    Generates embeddings for a list of text strings using the Gemini API.
    
    Args:
        texts: A list of text strings to embed.
        model: The Gemini embedding model to use (default: text-embedding-004).
        
    Returns:
        A list of float arrays (the vector embeddings), in the same order as the input texts.
    """
    if not texts or not client:
        return []
        
    try:
        # Using EmbedContentConfig to specify task_type
        config = types.EmbedContentConfig(
            task_type="RETRIEVAL_DOCUMENT"
        )
        
        # gemini-embedding-2 requires wrapping strings in Content objects for correct batch processing
        contents = [types.Content(parts=[types.Part.from_text(text=text)]) for text in texts]
        
        result = client.models.embed_content(
            model=model,
            contents=contents,
            config=config
        )
        
        # 'result.embeddings' contains a list of embedding objects. We need to extract the .values
        return [emb.values for emb in result.embeddings]
        
    except Exception as e:
        raise Exception(f"Failed to generate Gemini embeddings: {str(e)}")
