import sys
import os

# Ensure both workspace root and backend directory are in sys.path
backend_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(backend_dir)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)
if parent_dir not in sys.path:
    sys.path.insert(0, parent_dir)

import io
import base64
from fastapi import FastAPI, HTTPException, Query, Depends, Header
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Import FastAPI modular routers
try:
    from backend.routers import (
        auth, users, forms, ai, workflows, publish,
        submissions, uploads, export, dashboard, workspace
    )
    from backend.database import get_db_client, get_auth_client
except ImportError:
    from routers import (
        auth, users, forms, ai, workflows, publish,
        submissions, uploads, export, dashboard, workspace
    )
    from database import get_db_client, get_auth_client

load_dotenv()

app = FastAPI(
    title="FlowMind AI Backend REST API",
    description="Full Python FastAPI REST API Backend for FlowMind AI: Auth, Users, Forms, Versions, Fields, Conditional Logic, AI Schema Engine, Python DAG Workflows, Submissions, Exports, Dashboard, Notifications, Audit Logs, Settings, Roles, and Workspace Management.",
    version="2.0.0",
)

# CORS middleware enabling cross-origin requests with explicit origin validation
default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://localhost:3000",
    "https://flowmindforms-fd41c.web.app",
    "https://flowmindforms-fd41c.firebaseapp.com",
    "https://flowmindforms.web.app",
    "https://flowmindforms.firebaseapp.com",
    "https://flowmind-forms.web.app",
    "https://flowmind-forms.firebaseapp.com",
    "https://flowmindai-91fdb.web.app",
    "https://flowmindai-91fdb.firebaseapp.com",
]

env_cors = os.getenv("CORS_ORIGINS") or os.getenv("ALLOWED_ORIGINS")
allowed_origins = [o.strip() for o in env_cors.split(",") if o.strip()] if env_cors else default_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Mount all 11 modular APIRouters covering all 25 endpoint categories (with /api dual-mount for complete compatibility)
app.include_router(auth.router)
app.include_router(auth.router, prefix="/api")
app.include_router(users.router)
app.include_router(users.router, prefix="/api")
app.include_router(forms.router)
app.include_router(forms.router, prefix="/api")
app.include_router(ai.router)
app.include_router(workflows.router)
app.include_router(workflows.router, prefix="/api")
app.include_router(publish.router)
app.include_router(publish.router, prefix="/api")
app.include_router(submissions.router)
app.include_router(submissions.router, prefix="/api")
app.include_router(uploads.router)
app.include_router(uploads.router, prefix="/api")
app.include_router(export.router)
app.include_router(export.router, prefix="/api")
app.include_router(dashboard.router)
app.include_router(dashboard.router, prefix="/api")
app.include_router(workspace.router)
app.include_router(workspace.router, prefix="/api")


# Root and System Health Check Endpoints
@app.get("/", tags=["System"])
def read_root():
    return {
        "service": "FlowMind AI FastAPI Backend API",
        "version": "2.0.0",
        "message": "Welcome to FlowMind AI REST Backend API Server",
        "docs": "Visit /docs for interactive Swagger UI documentation",
        "health": "Visit /health for system status"
    }

@app.get("/health", tags=["System"])
def health_check():
    return {
        "status": "online",
        "service": "FlowMind AI FastAPI Backend",
        "version": "2.0.0",
        "database": "online" if get_db_client() else "in-memory fallback",
        "ai_engine_ready": True,
        "workflow_engine_ready": True,
    }

@app.get("/db-test", tags=["System"])
def db_test_endpoint():
    db = get_db_client()
    return {
        "connected": bool(db),
        "client": "Supabase Python Client" if db else "None",
        "status": "Healthy"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
