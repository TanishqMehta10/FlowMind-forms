from datetime import datetime
from fastapi import APIRouter, Depends, Request, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.submission import SubmissionCreateRequest, SubmissionResponse
from app.schemas.common import PaginatedResponse
from app.services.submission_service import submit_form, get_form_submissions, get_submission
from app.exceptions.custom_exceptions import AppException

router = APIRouter(
    tags=["Form Submissions"]
)


@router.post("/public/forms/{slug}/submit", response_model=SubmissionResponse)
def submit_public_form(
    slug: str,
    payload: SubmissionCreateRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    """
    Submits answers to a public published form.
    Does NOT require authentication.
    """
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    return submit_form(
        db=db,
        slug=slug,
        answers=payload.answers,
        submitted_by=None,
        ip_address=ip_address,
        user_agent=user_agent
    )


@router.get("/forms/{form_id}/submissions", response_model=PaginatedResponse[SubmissionResponse])
def get_form_submission_list(
    form_id: int,
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    search: str | None = None,
    status: str | None = None,
    sort: str | None = None,
    from_date: datetime | None = None,
    to_date: datetime | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves all submissions for a given form ID.
    Requires JWT authentication.
    """
    return get_form_submissions(
        db=db,
        form_id=form_id,
        page=page,
        limit=limit,
        search=search,
        status=status,
        sort=sort,
        from_date=from_date,
        )


@router.get("/submissions/{submission_id}", response_model=SubmissionResponse)
def get_submission_detail(
    submission_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves detail of a specific submission.
    Requires JWT authentication.
    """
    submission = get_submission(db, submission_id)
    if not submission:
        raise AppException("Submission not found", status_code=404)
    return submission
