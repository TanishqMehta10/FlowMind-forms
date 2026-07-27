from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.submission import SubmissionResponse
from app.schemas.common import PaginatedResponse
from app.services.submission_service import (
    get_all_submissions,
    get_submission,
    delete_submission,
)

router = APIRouter(
    prefix="/responses",
    tags=["Response Aliases"]
)


@router.get("", response_model=PaginatedResponse[SubmissionResponse])
def read_responses(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    search: str | None = None,
    status: str | None = None,
    sort: str | None = None,
    from_date: datetime | None = None,
    to_date: datetime | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieves all responses (submissions) in the system.
    Requires JWT authentication.
    """
    return get_all_submissions(
        db=db,
        page=page,
        limit=limit,
        search=search,
        status=status,
        sort=sort,
        from_date=from_date,
        to_date=to_date
    )


@router.get("/{response_id}", response_model=SubmissionResponse)
def read_response(
    response_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieves detail of a specific response.
    Requires JWT authentication.
    """
    response = get_submission(db, response_id)
    if not response:
        raise HTTPException(
            status_code=404,
            detail="Response not found"
        )
    return response


@router.delete("/{response_id}")
def remove_response(
    response_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Deletes a specific response.
    Requires JWT authentication.
    """
    deleted = delete_submission(db, response_id)
    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Response not found"
        )
    return {
        "message": "Response deleted successfully"
    }
