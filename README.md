# AI Knowledge Assistant

© 2026. All Rights Reserved.  
*This code is provided for portfolio demonstration purposes only. You may view it, but you may not copy, modify, distribute, or use this code for any commercial or personal purpose without explicit written permission.*

---

## Executive Overview

Organizations generate and store massive volumes of institutional knowledge across policies, contracts, technical specifications, reports, and internal manuals. Finding exact answers quickly is notoriously difficult—traditional keyword searches fail when terminology differs, and employees spend hours cross-referencing documents or asking coworkers.

**AI Knowledge Assistant** is an enterprise-grade Retrieval-Augmented Generation (RAG) system that allows users to ask natural language questions against multi-format documents, receive synthesized answers, and verify every claim through interactive, inline source citations.

---

## Key Capabilities & Features

- **Multi-Format Document Parsing**: Format-agnostic ingestion engine supporting PDF (`PyMuPDF`), Word documents (`DOCX`), Markdown (`MD`), Plain Text (`TXT`), and Tabular Data (`CSV`).
- **Conversational RAG AI with Grounded Citations**: Interactive chat interface with conversation memory and inline clickable citation badges (`[1]`, `[2]`) linked directly to exact source pages and text chunks.
- **Multi-Tab Citation Inspector**: Side-by-side document context panel that renders sequential source pages and highlights target citation bounding areas.
- **Hybrid Semantic + Keyword Search**: Combines ChromaDB vector search with exact-phrase match boosting, keyword density scoring, and strict L2 distance relevance thresholds (0.85 cutoff).
- **Knowledge Collections & Tagging**: Multi-tenant-ready organization allowing documents to be grouped into custom domains (*Legal*, *Engineering*, *HR*) and tagged for scoped search and chat retrieval.
- **Resume-From-Checkpoint Indexing**: Fault-tolerant background indexing engine that tracks `(page_number, chunk_index)` checkpoints, allowing interrupted or failed document extractions to resume without re-embedding previous pages.
- **Dynamic Institutional Analytics**: Real-time dashboard providing storage usage analytics, indexed document counts, query volume metrics, and pinned documents.

---

## System Architecture

The application is engineered with a **provider-agnostic, layered architecture** where storage, retrieval, orchestration, and presentation are decoupled behind abstract interfaces:

```
[ Multi-Format Files: PDF / DOCX / TXT / MD / CSV ]
                       │
                       ▼
         [ Normalized Extraction Layer ]
     (Format-Agnostic Ingestion Interface)
                       │
                       ▼
          [ Chunking & Vectorization ]
   (RecursiveCharacterSplitter + Gemini Embeddings)
                       │
       ┌───────────────┴───────────────┐
       ▼                               ▼
[ PostgreSQL 16 ]               [ ChromaDB ]
- Document Metadata            - Dense Vector Index
- Knowledge Collections        - Cosine/L2 Similarity
- Chat History & Citations     - Metadata Filtering
       ▲                               ▲
       └───────────────┬───────────────┘
                       │
             [ FastAPI Backend ]
  - Hybrid Search & Reranking Engine
  - Scoped Query Retrieval (Collection / Tag routing)
  - LLM Orchestration (Strict Grounding Prompts)
  - S3 / MinIO Object Storage Service
                       │
                       ▼
        [ React 18 + TypeScript SPA ]
  - Scoped Search & Chat Composer
  - Interactive Multi-Tab Citation Context Panel
  - Document Viewer with Term Highlighting & Auto-Scroll
  - Collections & Tag Management UI
```

---

## Technical Stack & Infrastructure

| Layer | Technologies | Architectural Rationale |
| :--- | :--- | :--- |
| **Frontend UI/UX** | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, Lucide Icons | Component-driven SPA with type safety, responsive design, and dynamic multi-tab context panels. |
| **State & Data Fetching** | TanStack Query (React Query) | Efficient caching, background refetching, and optimistic UI updates. |
| **Backend Framework** | FastAPI (Python 3.11+), Pydantic v2 | High-performance asynchronous REST API with automatic OpenAPI documentation and strict schema validation. |
| **Vector Database** | ChromaDB | Local/persistent high-performance vector store for embedding indexing and similarity search. |
| **Relational Database** | PostgreSQL 16 (`psycopg`), SQLAlchemy, Alembic | ACID-compliant relational store for documents, collections, chats, messages, citations, and JSONB document tags. |
| **Object Storage** | MinIO (S3-Compatible Object Store) | Cloud-native, scalable binary object storage replacing local disk persistence. |
| **AI & Embeddings** | Google Gemini 2.5/Flash, Gemini Embeddings, LangChain | Cost-efficient LLM reasoning with high-dimensional vector embeddings and standardized text chunking. |
| **Document Processing** | PyMuPDF (fitz), python-docx, csv, chardet | Native format parsers normalized under a unified extraction contract. |
| **Package Management** | Astral `uv` | Deterministic dependency locking with near-instant virtual environment sync. |
| **Containerization** | Docker, Multi-Stage Dockerfile, Docker Compose | Microservice orchestration isolating Frontend, Backend, PostgreSQL, and MinIO storage volumes. |

---

## Core Technical Workflows

### 1. Format-Agnostic Ingestion & Chunking Pipeline
1. **File Ingestion**: Files uploaded via the API are stored in MinIO object storage and registered in PostgreSQL with a `pending` status.
2. **Normalized Extraction**: Format-specific parsers extract text into a standardized `ExtractedDocument` payload containing normalized pages and section metadata.
3. **Recursive Chunking**: Content is split using `RecursiveCharacterTextSplitter` (e.g., 1000 chunk size, 200 overlap), retaining page number and chunk index metadata.
4. **Batched Vectorization**: Text chunks are embedded in 100-chunk batches using Gemini embeddings and stored persistently in ChromaDB with document and collection metadata tags.

### 2. Scoped RAG Retrieval & Grounded Answer Synthesis
1. **Scoped Query Filtering**: When a user selects a Knowledge Collection (e.g., *Legal*), the backend resolves all associated document IDs.
2. **Hybrid Semantic Retrieval**: Queries are embedded and matched against ChromaDB vectors filtered by `document_id IN (collection_doc_ids)`.
3. **Relevance Gating & Scoring**: Results below an L2 distance cutoff threshold (0.85) are discarded to eliminate irrelevant hallucinations. Passing chunks are scored using a normalized hybrid similarity algorithm combining semantic distance and exact-phrase frequency boosts.
4. **Prompt Construction**: A strict system prompt injects retrieved context chunks and instructs the model to only answer using provided evidence with bracketed citations (`[1]`, `[2]`).
5. **Citation Mapping**: The frontend maps bracketed citation indices back to precise database chunks, enabling one-click inspection in the side-by-side document context panel.

---

## Engineering Challenges & Design Decisions

- **Handling Low-Relevance Queries in Small Scopes**: In small or specialized collections, standard vector search can return low-similarity chunks even when no matching context exists. Implemented strict L2 distance thresholding (0.85 cutoff) and orphan-vector filters to ensure the LLM gracefully declares when information is missing rather than hallucinating.
- **Provider-Agnostic Strategy Pattern**: Decoupled LLM providers, embedding models, and vector stores into modular interfaces, allowing vector engines (ChromaDB ➔ Qdrant/Pinecone) and LLM providers (Gemini ➔ OpenAI/Anthropic) to be swapped via configuration without touching business logic.
- **S3 Object Size Aggregation**: Following migration to MinIO object storage, local disk file stats were replaced with a recursive S3 bucket traversal calculation paired with dynamic frontend unit formatters (Bytes, KB, MB, GB).
- **Fault-Tolerant Indexing**: Large documents can face transient API rate limits or network interruptions during embedding generation. Built an indexed checkpoint tracker (`page_number`, `chunk_index`) to enable single-click resume capabilities without re-embedding previously indexed pages.
