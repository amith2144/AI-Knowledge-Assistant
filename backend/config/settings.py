from pydantic_settings import BaseSettings, SettingsConfigDict
import os

# Find the root directory to load the correct .env file
root_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

class Settings(BaseSettings):
    # App Settings
    app_name: str = "AI Knowledge Assistant"
    
    # CORS Configuration
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    # API Keys
    gemini_api_key: str

    # Paths and configurations
    chroma_persist_dir: str = "chroma_data"
    
    # Load from .env file
    model_config = SettingsConfigDict(
        env_file=os.path.join(root_dir, ".env"), 
        env_file_encoding="utf-8", 
        extra="ignore"
    )


from functools import lru_cache

@lru_cache
def get_settings() -> Settings:
    return Settings()
