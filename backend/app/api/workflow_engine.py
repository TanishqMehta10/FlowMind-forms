from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.workflow import WorkflowInstanceResponse, WorkflowStepResponse, WorkflowTaskResponse
from app.services.workflow_engine_service import (
    start_execution,
    move_to_next_step,
    complete_workflow,
    cancel_workflow,
    get_current_step,
)
from app.exceptions.custom_exceptions import AppException

router = APIRouter(
    tags=["Workflow Execution Engine"]
)


@router.post("/workflow-instances/{instance_id}/start", response_model=WorkflowInstanceResponse)
def start_instance_execution(
    instance_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Triggers execution start for a pending workflow instance.
    Spawns the first task and changes status to 'in_progress'.
    Requires JWT authentication.
    """
    return start_execution(db, instance_id)


@router.post("/workflow-instances/{instance_id}/next", response_model=WorkflowTaskResponse | None)
def trigger_next_step(
    instance_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Transitions execution to the next configured step.
    Returns the newly created task, or null if the workflow was completed.
    Requires JWT authentication.
    """
    return move_to_next_step(db, instance_id)


@router.post("/workflow-instances/{instance_id}/complete", response_model=WorkflowInstanceResponse)
def force_complete_workflow(
    instance_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Manually resolves and completes the workflow execution.
    Requires JWT authentication.
    """
    return complete_workflow(db, instance_id)


@router.post("/workflow-instances/{instance_id}/cancel", response_model=WorkflowInstanceResponse)
def cancel_workflow_execution(
    instance_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Terminates the workflow execution, cancelling any active tasks.
    Requires JWT authentication.
    """
    return cancel_workflow(db, instance_id)


@router.get("/workflow-instances/{instance_id}/current-step", response_model=WorkflowStepResponse | None)
def current_active_step(
    instance_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves the detailed configuration of the currently active step.
    Returns null if no step is active (e.g. pending or completed workflow).
    Requires JWT authentication.
    """
    return get_current_step(db, instance_id)
