import os
import logging
import time
from typing import Optional

from google import genai
from google.genai import types
from google.genai.errors import APIError
from backend.config.settings import get_settings

settings = get_settings()

logger = logging.getLogger(__name__)

# Constants for retry logic
MAX_RETRIES = 3
INITIAL_BACKOFF = 2  # seconds

def get_client() -> genai.Client:
    api_key = settings.gemini_api_key
    if not api_key:
        raise ValueError("GEMINI_API_KEY is not set in settings")
    return genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(timeout=60000)
    )

def generate_response(
    system_prompt: str, 
    user_prompt: str, 
    temperature: float = 0.7, 
    max_output_tokens: int = 1024, 
    model: Optional[str] = None
) -> str:
    """
    Generates a response from the Gemini model using the provided prompts and settings.
    """
    model_name = model or os.getenv("GEMINI_MODEL_NAME", "gemini-3.5-flash")
    client = get_client()
    
    config = types.GenerateContentConfig(
        system_instruction=system_prompt,
        temperature=temperature,
        max_output_tokens=max_output_tokens
    )
    
    retries = 0
    while retries < MAX_RETRIES:
        try:
            logger.debug(f"Calling {model_name} (attempt {retries + 1}/{MAX_RETRIES})")
            response = client.models.generate_content(
                model=model_name,
                contents=user_prompt,
                config=config
            )
            return response.text
            
        except APIError as e:
            # Check for transient errors (like 429 Too Many Requests or 500s)
            if e.code == 429 or e.code >= 500:
                retries += 1
                if retries >= MAX_RETRIES:
                    logger.error(f"Max retries reached for LLM generation. Last error: {e}")
                    raise e
                    
                sleep_time = INITIAL_BACKOFF * (2 ** (retries - 1))
                
                # Google AI Studio free tier limits often require a full 60s wait
                if e.code == 429:
                    sleep_time = 65
                    
                logger.warning(f"Transient error {e.code} during LLM generation. Retrying in {sleep_time}s...")
                time.sleep(sleep_time)
            else:
                # Fail fast for 400 Bad Request, 401 Unauthorized, etc.
                logger.error(f"Non-retriable API Error {e.code} during LLM generation: {e}")
                raise e
        except Exception as e:
            # Catch other unexpected errors
            logger.error(f"Unexpected error during LLM generation: {e}")
            raise e
