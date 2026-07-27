from datetime import datetime
from sqlalchemy.orm import Session

from app.models.workflow import WorkflowInstance, WorkflowStep, WorkflowTask, WorkflowAuditLog
from app.models.user import User
from app.constants.workflow_constants import WorkflowInstanceStatus, WorkflowTaskStatus
from app.services.workflow_engine_service import move_to_next_step
from app.exceptions.custom_exceptions import AppException


def verify_task_permission(task: WorkflowTask, user: User):
    """
    Validates that the current user has permission to resolve the task.
    Permission is granted if the user is the direct assignee, possesses
    the targeted assignee role, or is the user who claimed the task.
    """
    allowed = False

    # Check direct user assignment
    if task.assigned_to_user_id is not None:
        if task.assigned_to_user_id == user.id:
            allowed = True

    # Check role group assignment
    if task.assigned_to_role is not None:
        if user.role == task.assigned_to_role:
            allowed = True

    # Check claimed by user
    if task.claimed_by is not None:
        if task.claimed_by == user.id:
            allowed = True

    if not allowed:
        raise AppException(
            "You do not have permission to perform action on this task",
            status_code=403
        )


def approve_task(
    db: Session,
    task_id: int,
    user: User,
    comments: str | None = None
) -> WorkflowTask:
    """
    Approves a workflow task. Marks it completed, records an audit log,
    and advances the instance to the next step.
    """
    # 1. Fetch task and validate active state
    task = db.query(WorkflowTask).filter(
        WorkflowTask.id == task_id,
        WorkflowTask.is_active == True
    ).first()
    if not task:
        raise AppException("Workflow task not found", status_code=404)

    if task.status not in [WorkflowTaskStatus.pending.value, WorkflowTaskStatus.claimed.value]:
        raise AppException("Task is not active", status_code=400)

    # 2. Fetch and validate instance status
    instance = db.query(WorkflowInstance).filter(WorkflowInstance.id == task.workflow_instance_id).first()
    if not instance:
        raise AppException("Workflow instance not found", status_code=404)

    if instance.status != WorkflowInstanceStatus.in_progress.value:
        raise AppException("Workflow instance is not active", status_code=400)

    # 3. Check permissions
    verify_task_permission(task, user)

    try:
        previous_status = task.status

        # 4. Resolve task
        task.status = WorkflowTaskStatus.completed.value
        task.completed_at = datetime.utcnow()
        if comments:
            task.comments = comments

        # 5. Record audit log
        audit = WorkflowAuditLog(
            workflow_instance_id=instance.id,
            workflow_step_id=task.workflow_step_id,
            task_id=task.id,
            actor_id=user.id,
            action="approve",
            previous_status=previous_status,
            new_status=WorkflowTaskStatus.completed.value,
            log_metadata={"comments": comments}
        )
        db.add(audit)
        db.commit()

        # Trigger Task Approved notification
        try:
            from app.services.notification_service import create_notification
            if instance.started_by:
                step = db.query(WorkflowStep).filter(WorkflowStep.id == task.workflow_step_id).first()
                step_name = step.name if step else "Workflow Step"
                create_notification(
                    db,
                    user_id=instance.started_by,
                    title="Task Approved",
                    message=f"The step '{step_name}' for your submission has been approved by {user.first_name} {user.last_name}."
                )
        except Exception as ne:
            print(f"Failed to create notification: {ne}")

        # 6. Progress the workflow via the Execution Engine
        move_to_next_step(db, instance.id)
        
        db.refresh(task)
        return task
    except Exception:
        db.rollback()
        raise


def reject_task(
    db: Session,
    task_id: int,
    user: User,
    comments: str | None = None
) -> WorkflowTask:
    """
    Rejects a workflow task. Terminates the parent workflow instance,
    cancels any other active tasks under the instance, and logs the action.
    """
    task = db.query(WorkflowTask).filter(
        WorkflowTask.id == task_id,
        WorkflowTask.is_active == True
    ).first()
    if not task:
        raise AppException("Workflow task not found", status_code=404)

    if task.status not in [WorkflowTaskStatus.pending.value, WorkflowTaskStatus.claimed.value]:
        raise AppException("Task is not active", status_code=400)

    instance = db.query(WorkflowInstance).filter(WorkflowInstance.id == task.workflow_instance_id).first()
    if not instance:
        raise AppException("Workflow instance not found", status_code=404)

    if instance.status != WorkflowInstanceStatus.in_progress.value:
        raise AppException("Workflow instance is not active", status_code=400)

    verify_task_permission(task, user)

    try:
        previous_status = task.status

        # 1. Update task properties
        task.status = WorkflowTaskStatus.rejected.value
        task.completed_at = datetime.utcnow()
        if comments:
            task.comments = comments

        # 2. Cancel remaining active tasks under this instance
        active_tasks = db.query(WorkflowTask).filter(
            WorkflowTask.workflow_instance_id == instance.id,
            WorkflowTask.id != task_id,
            WorkflowTask.status.in_([WorkflowTaskStatus.pending.value, WorkflowTaskStatus.claimed.value])
        ).all()

        for t in active_tasks:
            t.status = WorkflowTaskStatus.cancelled.value
            t.completed_at = datetime.utcnow()

        # 3. Update instance properties
        instance.status = WorkflowInstanceStatus.rejected.value
        instance.completed_at = datetime.utcnow()
        instance.current_step_id = None
        if instance.submission:
            instance.submission.status = "rejected"

        # 4. Record audit log
        audit = WorkflowAuditLog(
            workflow_instance_id=instance.id,
            workflow_step_id=task.workflow_step_id,
            task_id=task.id,
            actor_id=user.id,
            action="reject",
            previous_status=previous_status,
            new_status=WorkflowTaskStatus.rejected.value,
            log_metadata={"comments": comments}
        )
        db.add(audit)

        # Trigger Task Rejected notification
        try:
            from app.services.notification_service import create_notification
            if instance.started_by:
                step = db.query(WorkflowStep).filter(WorkflowStep.id == task.workflow_step_id).first()
                step_name = step.name if step else "Workflow Step"
                create_notification(
                    db,
                    user_id=instance.started_by,
                    title="Task Rejected",
                    message=f"The step '{step_name}' for your submission has been rejected by {user.first_name} {user.last_name}."
                )
        except Exception as ne:
            print(f"Failed to create notification: {ne}")
        db.commit()
        db.refresh(task)
        return task
    except Exception:
        db.rollback()
        raise


def return_task(
    db: Session,
    task_id: int,
    user: User,
    comments: str | None = None
) -> WorkflowTask:
    """
    Returns a workflow task to the submitter. Transitions both task and
    instance status to 'returned' and logs the action.
    """
    task = db.query(WorkflowTask).filter(
        WorkflowTask.id == task_id,
        WorkflowTask.is_active == True
    ).first()
    if not task:
        raise AppException("Workflow task not found", status_code=404)

    if task.status not in [WorkflowTaskStatus.pending.value, WorkflowTaskStatus.claimed.value]:
        raise AppException("Task is not active", status_code=400)

    instance = db.query(WorkflowInstance).filter(WorkflowInstance.id == task.workflow_instance_id).first()
    if not instance:
        raise AppException("Workflow instance not found", status_code=404)

    if instance.status != WorkflowInstanceStatus.in_progress.value:
        raise AppException("Workflow instance is not active", status_code=400)

    verify_task_permission(task, user)

    try:
        previous_status = task.status

        # 1. Update task properties
        # Since WorkflowTaskStatus doesn't have returned, let's use task.status = 'rejected' or update constant?
        # Wait, the prompt says "returned status. Task Status Enum: pending, claimed, completed, rejected, cancelled"
        # Ah! The Task Status Enum listed in Phase 4 did not have 'returned'. But wait:
        # In return_task: "Task status = returned. Workflow Instance status = returned".
        # Oh, let's verify if 'returned' is supported by task. Since it is requested for Task status, we can store it
        # in the DB string field task.status = "returned".
        task.status = "returned"
        task.completed_at = datetime.utcnow()
        if comments:
            task.comments = comments

        # 2. Update instance properties
        instance.status = WorkflowInstanceStatus.returned.value
        instance.completed_at = datetime.utcnow()
        if instance.submission:
            instance.submission.status = "returned"

        # 3. Record audit log
        audit = WorkflowAuditLog(
            workflow_instance_id=instance.id,
            workflow_step_id=task.workflow_step_id,
            task_id=task.id,
            actor_id=user.id,
            action="return",
            previous_status=previous_status,
            new_status="returned",
            log_metadata={"comments": comments}
        )
        db.add(audit)

        db.commit()
        db.refresh(task)
        return task
    except Exception:
        db.rollback()
        raise


def add_comment(
    db: Session,
    task_id: int,
    user: User,
    comments: str
) -> WorkflowTask:
    """
    Appends a comment to an active task without progressing the state.
    Records a comment audit log event.
    """
    task = db.query(WorkflowTask).filter(
        WorkflowTask.id == task_id,
        WorkflowTask.is_active == True
    ).first()
    if not task:
        raise AppException("Workflow task not found", status_code=404)

    verify_task_permission(task, user)

    try:
        task.comments = f"{task.comments}\n{comments}" if task.comments else comments

        audit = WorkflowAuditLog(
            workflow_instance_id=task.workflow_instance_id,
            workflow_step_id=task.workflow_step_id,
            task_id=task.id,
            actor_id=user.id,
            action="comment",
            previous_status=task.status,
            new_status=task.status,
            log_metadata={"comment": comments}
        )
        db.add(audit)

        # Trigger Comment Added notification
        try:
            from app.services.notification_service import create_notification
            instance = db.query(WorkflowInstance).filter(WorkflowInstance.id == task.workflow_instance_id).first()
            if instance and instance.started_by and instance.started_by != user.id:
                create_notification(
                    db,
                    user_id=instance.started_by,
                    title="Comment Added",
                    message=f"A new comment was added by {user.first_name} {user.last_name} to your workflow task."
                )
        except Exception as ne:
            print(f"Failed to create notification: {ne}")

        db.commit()
        db.refresh(task)
        return task
    except Exception:
        db.rollback()
        raise
