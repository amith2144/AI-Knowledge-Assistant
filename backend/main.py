from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.config.settings import get_settings

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description="API for AI Knowledge Assistant"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from backend.api import documents, chat, search, collections

@app.get("/health", tags=["System"])
def health_check():
    return {"status": "ok", "message": "API is running"}

app.include_router(documents.router)
app.include_router(collections.router)
app.include_router(chat.router)
app.include_router(search.router)
