from datetime import datetime
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.models.workflow import WorkflowInstance, WorkflowStep, WorkflowTask
from app.models.user import User
from app.schemas.workflow import WorkflowTaskCreate, WorkflowTaskUpdate
from app.exceptions.custom_exceptions import AppException


def create_task(
    db: Session,
    instance_id: int,
    schema: WorkflowTaskCreate,
    assigned_by: int | None = None
) -> WorkflowTask:
    """
    Creates a new workflow task for a workflow instance.

    Validates:
    - Workflow instance exists.
    - Workflow step exists.
    - Step belongs to the workflow definition of the instance.
    - Assigned user exists (if user assignment).
    - Assignment details match assignee type (role or user).
    """
    # 1. Validate instance exists
    instance = db.query(WorkflowInstance).filter(WorkflowInstance.id == instance_id).first()
    if not instance:
        raise AppException("Workflow instance not found", status_code=404)

    # 2. Validate step exists
    step = db.query(WorkflowStep).filter(
        WorkflowStep.id == schema.workflow_step_id,
        WorkflowStep.is_active == True
    ).first()
    if not step:
        raise AppException("Workflow step not found", status_code=404)

    # 3. Validate step matches definition
    if step.workflow_definition_id != instance.workflow_definition_id:
        raise AppException(
            "Workflow step does not belong to this workflow definition",
            status_code=400
        )

    # 4. Resolve assignment targets
    user_id = schema.assigned_to_user_id
    role = schema.assigned_to_role
    if user_id is None and role is None:
        user_id = step.assigned_user_id
        role = step.assigned_role

    # 5. Validate assignee targets match type requirements
    if step.assignee_type == "user":
        if user_id is None:
            raise AppException("User ID is required for this step", status_code=400)
        # Check user exists
        user_exists = db.query(User).filter(User.id == user_id).first()
        if not user_exists:
            raise AppException("Assigned user not found", status_code=400)
    elif step.assignee_type == "role":
        if not role or not role.strip():
            raise AppException("Role is required for this step", status_code=400)

    try:
        task = WorkflowTask(
            workflow_instance_id=instance_id,
            workflow_step_id=schema.workflow_step_id,
            assigned_to_user_id=user_id,
            assigned_to_role=role,
            assigned_by=assigned_by,
            status="pending",
            due_at=schema.due_at,
            is_active=True
        )
        db.add(task)
        db.flush()
        db.refresh(task)

        # Trigger Task Assigned notification
        try:
            from app.services.notification_service import create_notification
            step = db.query(WorkflowStep).filter(WorkflowStep.id == task.workflow_step_id).first()
            step_name = step.name if step else "Workflow Step"
            
            if task.assigned_to_user_id:
                create_notification(
                    db,
                    user_id=task.assigned_to_user_id,
                    title="Task Assigned",
                    message=f"You have been assigned a new task: {step_name}."
                )
            elif task.assigned_to_role:
                role_users = db.query(User).filter(User.role == task.assigned_to_role).all()
                for ru in role_users:
                    create_notification(
                        db,
                        user_id=ru.id,
                        title="Task Assigned to Role",
                        message=f"A new task '{step_name}' has been assigned to your role group '{task.assigned_to_role}'."
                    )
        except Exception as ne:
            print(f"Failed to create notification: {ne}")

        return task
    except Exception:
        db.rollback()
        raise


def get_task(db: Session, task_id: int) -> WorkflowTask | None:
    """
    Retrieves an active workflow task by ID.
    """
    return db.query(WorkflowTask).filter(
        WorkflowTask.id == task_id,
        WorkflowTask.is_active == True
    ).first()


def get_tasks_by_instance(db: Session, instance_id: int) -> list[WorkflowTask]:
    """
    Retrieves all active workflow tasks for an instance.
    """
    return db.query(WorkflowTask).filter(
        WorkflowTask.workflow_instance_id == instance_id,
        WorkflowTask.is_active == True
    ).order_by(WorkflowTask.created_at.asc()).all()


def get_my_tasks(
    db: Session,
    user: User,
    page: int = 1,
    limit: int = 10,
    search: str | None = None,
    status: str | None = None,
    sort: str | None = None,
    from_date: datetime | None = None,
    to_date: datetime | None = None
) -> dict:
    """
    Retrieves active pending or claimed tasks assigned directly to the user or their role with pagination and search.
    """
    filters = [WorkflowTask.assigned_to_user_id == user.id]
    if user.role:
        filters.append(WorkflowTask.assigned_to_role == user.role)

    query = db.query(WorkflowTask).filter(
        WorkflowTask.is_active == True,
        or_(*filters)
    )

    if status:
        query = query.filter(WorkflowTask.status == status)
    else:
        query = query.filter(WorkflowTask.status.in_(["pending", "claimed"]))

    if search:
        query = query.filter(
            or_(
                WorkflowTask.comments.ilike(f"%{search}%"),
                WorkflowTask.status.ilike(f"%{search}%")
            )
        )

    if from_date:
        query = query.filter(WorkflowTask.created_at >= from_date)
    if to_date:
        query = query.filter(WorkflowTask.created_at <= to_date)

    if sort:
        col, order = sort.split("_") if "_" in sort else (sort, "asc")
        attr = getattr(WorkflowTask, col, None)
        if attr:
            query = query.order_by(attr.desc() if order == "desc" else attr.asc())
    else:
        query = query.order_by(WorkflowTask.created_at.desc())

    total = query.count()
    offset = (page - 1) * limit
    items = query.offset(offset).limit(limit).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit
    }



def claim_task(db: Session, task_id: int, user_id: int) -> WorkflowTask:
    """
    Claims a task from a role-based queue for a specific user.

    Validates:
    - Task exists.
    - Task status is currently 'pending'.
    - Task has not already been claimed or completed.
    """
    task = db.query(WorkflowTask).filter(
        WorkflowTask.id == task_id,
        WorkflowTask.is_active == True
    ).first()
    if not task:
        raise AppException("Workflow task not found", status_code=404)

    if task.status != "pending":
        raise AppException("Only pending tasks can be claimed", status_code=400)

    if task.claimed_by is not None:
        raise AppException("Task has already been claimed or completed", status_code=400)

    try:
        task.claimed_by = user_id
        task.status = "claimed"
        db.commit()
        db.refresh(task)
        return task
    except Exception:
        db.rollback()
        raise


def update_task(db: Session, task_id: int, schema: WorkflowTaskUpdate) -> WorkflowTask:
    """
    Updates properties of an active workflow task.
    Sets completed_at timestamp if final status is reached.
    """
    task = db.query(WorkflowTask).filter(
        WorkflowTask.id == task_id,
        WorkflowTask.is_active == True
    ).first()
    if not task:
        raise AppException("Workflow task not found", status_code=404)

    try:
        if schema.status is not None:
            # Check completed transition safety
            if task.status in ["completed", "rejected", "cancelled"]:
                raise AppException("Cannot modify completed, rejected, or cancelled tasks", status_code=400)
            
            task.status = schema.status.value
            if schema.status.value in ["completed", "rejected", "cancelled"]:
                task.completed_at = datetime.utcnow()

        if schema.comments is not None:
            task.comments = schema.comments

        if schema.claimed_by is not None:
            if task.status != "pending" and task.claimed_by != schema.claimed_by:
                raise AppException("Task has already been claimed or completed", status_code=400)
            task.claimed_by = schema.claimed_by

        if schema.due_at is not None:
            task.due_at = schema.due_at

        db.commit()
        db.refresh(task)
        return task
    except Exception:
        db.rollback()
        raise


def delete_task(db: Session, task_id: int) -> bool:
    """
    Soft-deletes a workflow task.
    """
    task = db.query(WorkflowTask).filter(
        WorkflowTask.id == task_id,
        WorkflowTask.is_active == True
    ).first()
    if not task:
        return False

    try:
        task.is_active = False
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise
