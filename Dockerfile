# FlowMind AI Backend Production Dockerfile for Google Cloud Run
FROM python:3.10-slim

# Set environment variables to optimize Python for containerized environments
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PORT=8080

WORKDIR /app

# Install minimal system dependencies required for cryptography, pillow, and C-extensions
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy python dependencies file and install
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy FastAPI backend application source code
COPY backend/ ./backend/
COPY api/ ./api/

# Expose target application port
EXPOSE 8080

# Start FastAPI application with Uvicorn bound to 0.0.0.0 and PORT environment variable
CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8080}"]
