from datetime import datetime
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.workflow import (
    WorkflowInstanceCreate,
    WorkflowInstanceUpdate,
    WorkflowInstanceResponse,
)
from app.schemas.common import PaginatedResponse
from app.services.workflow_instance_service import (
    create_workflow_instance,
    get_workflow_instance,
    get_active_instance,
    update_workflow_instance_status,
    get_all_workflow_instances,
)
from app.exceptions.custom_exceptions import AppException

router = APIRouter(
    tags=["Workflow Instances"]
)


@router.get("/workflow-instances", response_model=PaginatedResponse[WorkflowInstanceResponse])
def list_workflow_instances(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    status: str | None = None,
    sort: str | None = None,
    from_date: datetime | None = None,
    to_date: datetime | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Lists all workflow instances globally in the system.
    Requires JWT authentication.
    """
    return get_all_workflow_instances(
        db=db,
        page=page,
        limit=limit,
        status=status,
        sort=sort,
        from_date=from_date,
        to_date=to_date
    )



@router.post("/submissions/{submission_id}/start-workflow", response_model=WorkflowInstanceResponse, status_code=201)
def start_workflow(
    submission_id: int,
    payload: WorkflowInstanceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Spawns and initializes a workflow instance for a submission.
    Requires JWT authentication.
    """
    return create_workflow_instance(
        db=db,
        submission_id=submission_id,
        schema=payload,
        started_by=current_user.id
    )


@router.get("/workflow-instances/{instance_id}", response_model=WorkflowInstanceResponse)
def get_instance(
    instance_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves the detailed status of a workflow instance by ID.
    Requires JWT authentication.
    """
    instance = get_workflow_instance(db, instance_id)
    if not instance:
        raise AppException("Workflow instance not found", status_code=404)
    return instance


@router.get("/submissions/{submission_id}/workflow", response_model=WorkflowInstanceResponse)
def get_submission_workflow(
    submission_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves the active workflow instance for a submission.
    Requires JWT authentication.
    """
    instance = get_active_instance(db, submission_id)
    if not instance:
        raise AppException("No active workflow instance found for this submission", status_code=404)
    return instance


@router.put("/workflow-instances/{instance_id}/status", response_model=WorkflowInstanceResponse)
def update_status(
    instance_id: int,
    payload: WorkflowInstanceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Updates status or current step of a workflow instance.
    Requires JWT authentication.
    """
    return update_workflow_instance_status(db, instance_id, payload)
