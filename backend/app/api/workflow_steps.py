from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.workflow import (
    WorkflowStepCreate,
    WorkflowStepUpdate,
    WorkflowStepResponse,
)
from app.services.workflow_step_service import (
    create_step,
    get_step,
    get_steps_by_workflow,
    update_step,
    delete_step,
)
from app.exceptions.custom_exceptions import AppException

router = APIRouter(
    tags=["Workflow Steps"]
)


@router.post("/workflows/{workflow_id}/steps", response_model=WorkflowStepResponse, status_code=201)
def add_step(
    workflow_id: int,
    payload: WorkflowStepCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Creates a new workflow step under the specified workflow definition ID.
    Requires JWT authentication.
    """
    return create_step(db, workflow_id, payload)


@router.get("/workflows/{workflow_id}/steps", response_model=list[WorkflowStepResponse])
def get_steps(
    workflow_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Lists all active steps in a workflow, sorted by step_order.
    Requires JWT authentication.
    """
    return get_steps_by_workflow(db, workflow_id)


@router.get("/workflow-steps/{step_id}", response_model=WorkflowStepResponse)
def get_step_detail(
    step_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves the detailed configuration of an active workflow step.
    Requires JWT authentication.
    """
    step = get_step(db, step_id)
    if not step:
        raise AppException("Workflow step not found", status_code=404)
    return step


@router.put("/workflow-steps/{step_id}", response_model=WorkflowStepResponse)
def modify_step(
    step_id: int,
    payload: WorkflowStepUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Updates properties of an active workflow step.
    Requires JWT authentication.
    """
    return update_step(db, step_id, payload)


@router.delete("/workflow-steps/{step_id}")
def remove_step(
    step_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Soft-deletes a workflow step.
    Requires JWT authentication.
    """
    deleted = delete_step(db, step_id)
    if not deleted:
        raise AppException("Workflow step not found", status_code=404)
    return {"success": True}
