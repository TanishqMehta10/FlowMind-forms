from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.workflow import WorkflowTaskResponse
from app.schemas.dashboard import (
    DashboardSummary,
    RecentSubmissionResponse,
    RecentActivityResponse,
)
from app.services.dashboard_service import (
    get_my_dashboard,
    get_my_pending_tasks,
    get_recent_submissions,
    get_workflow_summary,
    get_submission_history,
)

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


@router.get("", response_model=DashboardSummary)
def read_my_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves aggregated dashboard statistics and KPIs.
    Requires JWT authentication.
    """
    return get_my_dashboard(db, current_user)


@router.get("/my-tasks", response_model=list[WorkflowTaskResponse])
def read_my_pending_tasks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves active pending or claimed tasks assigned directly to the current user or their role.
    Requires JWT authentication.
    """
    return get_my_pending_tasks(db, current_user)


@router.get("/workflow-summary", response_model=dict)
def read_workflow_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves workflow status summary counts.
    Requires JWT authentication.
    """
    return get_workflow_summary(db)


@router.get("/recent-submissions", response_model=list[RecentSubmissionResponse])
def read_recent_submissions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves the 10 most recent form submissions.
    Requires JWT authentication.
    """
    return get_recent_submissions(db)


@router.get("/recent-activity", response_model=list[RecentActivityResponse])
def read_recent_activity(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves the 10 most recent workflow log events.
    Requires JWT authentication.
    """
    return get_submission_history(db)
