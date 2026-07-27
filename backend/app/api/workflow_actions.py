from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.workflow import (
    WorkflowTaskResponse,
    TaskActionRequest,
    TaskCommentRequest,
)
from app.services.workflow_action_service import (
    approve_task,
    reject_task,
    return_task,
    add_comment,
)

router = APIRouter(
    tags=["Workflow Actions"]
)


@router.post("/workflow-tasks/{task_id}/approve", response_model=WorkflowTaskResponse)
def approve(
    task_id: int,
    payload: TaskActionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Approves a workflow task, transitioning it to 'completed' and advancing the execution.
    Requires JWT authentication.
    """
    return approve_task(
        db=db,
        task_id=task_id,
        user=current_user,
        comments=payload.comments
    )


@router.post("/workflow-tasks/{task_id}/reject", response_model=WorkflowTaskResponse)
def reject(
    task_id: int,
    payload: TaskActionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Rejects a workflow task, terminating the parent workflow instance and cancelling other active tasks.
    Requires JWT authentication.
    """
    return reject_task(
        db=db,
        task_id=task_id,
        user=current_user,
        comments=payload.comments
    )


@router.post("/workflow-tasks/{task_id}/return", response_model=WorkflowTaskResponse)
def send_back(
    task_id: int,
    payload: TaskActionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Returns a workflow task to the submitter, setting both the task and instance status to 'returned'.
    Requires JWT authentication.
    """
    return return_task(
        db=db,
        task_id=task_id,
        user=current_user,
        comments=payload.comments
    )


@router.post("/workflow-tasks/{task_id}/comment", response_model=WorkflowTaskResponse)
def comment(
    task_id: int,
    payload: TaskCommentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Appends a comment to a workflow task without changing its status.
    Requires JWT authentication.
    """
    return add_comment(
        db=db,
        task_id=task_id,
        user=current_user,
        comments=payload.comment
    )
