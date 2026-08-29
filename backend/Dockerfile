FROM python:3.12-slim

# Install uv
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app

# Set up virtual environment
ENV VIRTUAL_ENV=/opt/venv
RUN uv venv $VIRTUAL_ENV
ENV PATH="$VIRTUAL_ENV/bin:$PATH"

# Copy pyproject.toml first to cache dependencies
COPY backend/pyproject.toml /app/backend/

# Install dependencies using uv
RUN uv pip install -r /app/backend/pyproject.toml

# Set environment variables
ENV PYTHONPATH="/app:$PYTHONPATH"

# Copy the rest of the backend source code
COPY backend/ /app/backend/

# Expose port
EXPOSE 8000

# Start the application
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
