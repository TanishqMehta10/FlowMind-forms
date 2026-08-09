from fastapi import APIRouter, HTTPException, Query
from typing import Dict, Any, Optional
import datetime
import uuid
try:
    from backend.models import PublishModel, SubmissionModel
    from backend.database import db_get_form, db_update_form, db_create_submission, db_get_form_fields
    from backend.qr_service import generate_qr_png_bytes
except ImportError:
    from models import PublishModel, SubmissionModel
    from database import db_get_form, db_update_form, db_create_submission, db_get_form_fields
    from qr_service import generate_qr_png_bytes

router = APIRouter(tags=["Publish & Public Forms"])

# ============ Publish Management ============
@router.post("/publish/{form_id}", response_model=PublishModel)
def publish_form(form_id: str):
    form = db_get_form(form_id)
    if not form:
        raise HTTPException(status_code=404, detail="Form not found")
    
    slug = form.get("share_slug") or f"f-{form_id[:8]}"
    db_update_form(form_id, {"status": "published", "share_slug": slug})
    
    public_url = f"http://localhost:5173/#/f/{slug}"
    return {
        "form_id": form_id,
        "share_slug": slug,
        "is_published": True,
        "public_url": public_url,
        "qr_code_url": f"/api/qr/generate?url={public_url}",
        "password_protected": bool(form.get("password_protect", False)),
        "published_at": datetime.datetime.utcnow().isoformat()
    }

@router.get("/publish/{form_id}", response_model=PublishModel)
def get_publish_status(form_id: str):
    form = db_get_form(form_id)
    if not form:
        raise HTTPException(status_code=404, detail="Form not found")
    
    slug = form.get("share_slug") or f"f-{form_id[:8]}"
    public_url = f"http://localhost:5173/#/f/{slug}"
    return {
        "form_id": form_id,
        "share_slug": slug,
        "is_published": form.get("status") == "published",
        "public_url": public_url,
        "qr_code_url": f"/api/qr/generate?url={public_url}",
        "password_protected": bool(form.get("password_protect", False)),
        "published_at": form.get("updated_at")
    }

@router.put("/publish/{form_id}", response_model=PublishModel)
def update_publish_settings(form_id: str, patch: Dict[str, Any]):
    db_update_form(form_id, patch)
    return get_publish_status(form_id)

@router.delete("/publish/{form_id}")
def unpublish_form(form_id: str):
    db_update_form(form_id, {"status": "draft"})
    return {"message": "Form unpublished", "status": "draft"}

# ============ Public Forms (No Auth Needed) ============
@router.get("/public/forms/{slug}")
def get_public_form(slug: str):
    form = db_get_form(slug)
    if not form:
        raise HTTPException(status_code=404, detail="Public form not found or link expired.")
    
    fields = db_get_form_fields(form["id"])
    return {
        "id": form["id"],
        "title": form.get("title", "Public Form"),
        "description": form.get("description", ""),
        "emoji": form.get("emoji", "📝"),
        "color": form.get("color", "royal"),
        "status": form.get("status", "published"),
        "fields": fields,
        "share_slug": form.get("share_slug", slug),
    }

@router.post("/public/forms/{slug}/submit")
def submit_public_form(slug: str, payload: Dict[str, Any]):
    form = db_get_form(slug)
    if not form:
        raise HTTPException(status_code=404, detail="Public form not found.")
    
    sub_data = {
        "form_id": form["id"],
        "respondent": payload.get("respondent") or payload.get("Full Name") or "Anonymous Respondent",
        "email": payload.get("email") or payload.get("Email Address") or "respondent@example.com",
        "status": "pending",
        "priority": "medium",
        "data": payload,
        "created_at": datetime.datetime.utcnow().isoformat()
    }
    created = db_create_submission(sub_data)
    return {"message": "Form submission recorded successfully!", "submission": created or sub_data}
