from pydantic_settings import BaseSettings, SettingsConfigDict
import os

# Find the root directory to load the correct .env file
root_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

class Settings(BaseSettings):
    # App Settings
    app_name: str = "AI Knowledge Assistant"
    
    # CORS Configuration
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    # API Keys
    gemini_api_key: str

    # Paths and configurations
    chroma_persist_dir: str = "chroma_data"
    
    # Database Configuration (PostgreSQL)
    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/knowledge_assistant"

    # MinIO Object Storage Configuration
    minio_endpoint: str = "localhost:9000"
    minio_access_key: str = "minioadmin"
    minio_secret_key: str = "minioadmin"
    minio_bucket_name: str = "knowledge-documents"
    minio_secure: bool = False
    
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
