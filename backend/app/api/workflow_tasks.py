from datetime import datetime
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.workflow import (
    WorkflowTaskCreate,
    WorkflowTaskUpdate,
    WorkflowTaskResponse,
)
from app.schemas.common import PaginatedResponse
from app.services.workflow_task_service import (
    create_task,
    get_task,
    get_tasks_by_instance,
    get_my_tasks,
    claim_task,
    update_task,
    delete_task,
)
from app.exceptions.custom_exceptions import AppException

router = APIRouter(
    tags=["Workflow Tasks"]
)


@router.post("/workflow-instances/{instance_id}/tasks", response_model=WorkflowTaskResponse, status_code=201)
def add_task(
    instance_id: int,
    payload: WorkflowTaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Creates a new workflow task for a workflow instance.
    Requires JWT authentication.
    """
    return create_task(
        db=db,
        instance_id=instance_id,
        schema=payload,
        assigned_by=current_user.id
    )


@router.get("/workflow-instances/{instance_id}/tasks", response_model=list[WorkflowTaskResponse])
def get_instance_tasks(
    instance_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Lists all active tasks under a specific workflow instance.
    Requires JWT authentication.
    """
    return get_tasks_by_instance(db, instance_id)


@router.get("/tasks/my", response_model=PaginatedResponse[WorkflowTaskResponse])
def list_my_tasks(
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
    Lists all active tasks assigned directly to the current user or their role.
    Requires JWT authentication.
    """
    return get_my_tasks(
        db=db,
        user=current_user,
        page=page,
        limit=limit,
        search=search,
        status=status,
        sort=sort,
        from_date=from_date,
        )


@router.get("/workflow-tasks/{task_id}", response_model=WorkflowTaskResponse)
def get_task_detail(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves detailed properties of an active workflow task by ID.
    Requires JWT authentication.
    """
    task = get_task(db, task_id)
    if not task:
        raise AppException("Workflow task not found", status_code=404)
    return task


@router.post("/workflow-tasks/{task_id}/claim", response_model=WorkflowTaskResponse)
def claim_user_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Claims a task from a role group queue for the authenticated user.
    Requires JWT authentication.
    """
    return claim_task(db, task_id, current_user.id)


@router.put("/workflow-tasks/{task_id}", response_model=WorkflowTaskResponse)
def modify_task(
    task_id: int,
    payload: WorkflowTaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Updates properties of an active workflow task.
    Requires JWT authentication.
    """
    return update_task(db, task_id, payload)


@router.delete("/workflow-tasks/{task_id}")
def remove_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Soft-deletes a workflow task.
    Requires JWT authentication.
    """
    deleted = delete_task(db, task_id)
    if not deleted:
        raise AppException("Workflow task not found", status_code=404)
    return {"success": True}
