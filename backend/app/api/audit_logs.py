from datetime import datetime
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.workflow import WorkflowAuditLogResponse
from app.schemas.common import PaginatedResponse
from app.services.audit_log_service import (
    get_all_audit_logs,
    get_audit_logs_by_workflow,
    get_audit_logs_by_submission,
)

router = APIRouter(
    prefix="/audit-logs",
    tags=["Audit Logs"]
)


@router.get("", response_model=PaginatedResponse[WorkflowAuditLogResponse])
def read_audit_logs(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    actor_id: int | None = None,
    action: str | None = None,
    from_date: datetime | None = None,
    to_date: datetime | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves a paginated list of all workflow audit logs in the system, with optional filters.
    Requires JWT authentication.
    """
    return get_all_audit_logs(
        db=db,
        page=page,
        limit=limit,
        actor_id=actor_id,
        action=action,
        from_date=from_date,
        to_date=to_date,
        search=search
    )


@router.get("/{workflow_id}", response_model=PaginatedResponse[WorkflowAuditLogResponse])
def read_audit_logs_by_workflow(
    workflow_id: int,
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves audit logs for a specific workflow instance.
    Requires JWT authentication.
    """
    return get_audit_logs_by_workflow(
        db=db,
        workflow_instance_id=workflow_id,
        page=page,
        limit=limit
    )


@router.get("/submission/{submission_id}", response_model=PaginatedResponse[WorkflowAuditLogResponse])
def read_audit_logs_by_submission(
    submission_id: int,
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves audit logs associated with a form submission.
    Requires JWT authentication.
    """
    return get_audit_logs_by_submission(
        db=db,
        submission_id=submission_id,
        page=page,
        limit=limit
    )
