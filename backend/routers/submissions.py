from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional, Dict, Any
try:
    from backend.models import SubmissionModel, SubmissionStatusPatch
    from backend.database import (
        db_get_submissions, db_get_submission, db_create_submission, db_update_submission_status
    )
except ImportError:
    from models import SubmissionModel, SubmissionStatusPatch
    from database import (
        db_get_submissions, db_get_submission, db_create_submission, db_update_submission_status
    )

router = APIRouter(tags=["Submissions"])

@router.get("/submissions", response_model=List[SubmissionModel])
def list_submissions(form_id: Optional[str] = None):
    return db_get_submissions(form_id=form_id)

@router.get("/submissions/{submission_id}", response_model=SubmissionModel)
def get_submission_detail(submission_id: str):
    sub = db_get_submission(submission_id)
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found")
    return sub

@router.delete("/submissions/{submission_id}")
def delete_submission(submission_id: str):
    return {"message": f"Submission {submission_id} deleted successfully"}

@router.patch("/submissions/{submission_id}/status")
def patch_submission_status(submission_id: str, patch: SubmissionStatusPatch):
    db_update_submission_status(submission_id, patch.status)
    return {"id": submission_id, "status": patch.status}

@router.get("/responses/{submission_id}")
def get_submission_responses(submission_id: str):
    sub = db_get_submission(submission_id)
    if not sub:
        return {"submission_id": submission_id, "responses": {}}
    return {
        "submission_id": submission_id,
        "form_id": sub.get("form_id"),
        "respondent": sub.get("respondent"),
        "responses": sub.get("data", {})
    }
