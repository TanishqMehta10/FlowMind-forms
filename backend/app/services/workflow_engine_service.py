from datetime import datetime
from sqlalchemy.orm import Session

from app.models.workflow import WorkflowInstance, WorkflowStep, WorkflowTask
from app.constants.workflow_constants import WorkflowInstanceStatus, WorkflowTaskStatus
from app.schemas.workflow import WorkflowTaskCreate, WorkflowInstanceUpdate
from app.services.workflow_instance_service import get_workflow_instance, update_workflow_instance_status
from app.services.workflow_step_service import get_step, get_steps_by_workflow
from app.services.workflow_task_service import create_task
from app.exceptions.custom_exceptions import AppException


def start_execution(db: Session, instance_id: int) -> WorkflowInstance:
    """
    Starts workflow execution for a pending instance.
    Locates the lowest ordered step, spawns the first task, 
    and transitions instance status to 'in_progress'.
    """
    instance = get_workflow_instance(db, instance_id)
    if not instance:
        raise AppException("Workflow instance not found", status_code=404)

    if instance.status != WorkflowInstanceStatus.pending.value:
        raise AppException("Workflow instance is already started or completed", status_code=400)

    # 1. Fetch active steps configured for this workflow
    steps = get_steps_by_workflow(db, instance.workflow_definition_id)
    if not steps:
        raise AppException("No workflow steps configured for this workflow definition", status_code=400)

    # 2. Get the first step (lowest step_order)
    first_step = steps[0]

    # 3. Verify no active task already exists (duplicate prevention)
    dup_task = db.query(WorkflowTask).filter(
        WorkflowTask.workflow_instance_id == instance_id,
        WorkflowTask.workflow_step_id == first_step.id,
        WorkflowTask.status.in_([WorkflowTaskStatus.pending.value, WorkflowTaskStatus.claimed.value]),
        WorkflowTask.is_active == True
    ).first()
    if dup_task:
        raise AppException("Duplicate active task exists for this step", status_code=400)

    try:
        # 4. Create the first workflow task (using direct task service)
        create_task(
            db=db,
            instance_id=instance_id,
            schema=WorkflowTaskCreate(
                workflow_step_id=first_step.id,
                assigned_to_user_id=first_step.assigned_user_id,
                assigned_to_role=first_step.assigned_role
            ),
            assigned_by=instance.started_by
        )

        # 5. Transition instance status to in_progress and assign current step ID
        instance.status = WorkflowInstanceStatus.in_progress.value
        instance.current_step_id = first_step.id
        if instance.submission:
            instance.submission.status = "in_progress"
        db.commit()
        db.refresh(instance)
        return instance
    except Exception:
        db.rollback()
        raise


def move_to_next_step(db: Session, instance_id: int) -> WorkflowTask | None:
    """
    Orchestrates transition to the next active step.
    If no subsequent step is configured, automatically completes the workflow.
    """
    instance = get_workflow_instance(db, instance_id)
    if not instance:
        raise AppException("Workflow instance not found", status_code=404)

    if instance.status != WorkflowInstanceStatus.in_progress.value:
        raise AppException("Workflow instance is not in progress", status_code=400)

    if not instance.current_step_id:
        raise AppException("No current step active for this workflow instance", status_code=400)

    # Get details of current step
    current_step = get_step(db, instance.current_step_id)
    if not current_step:
        raise AppException("Current step not found", status_code=404)

    # Find the next step with step_order > current_step.step_order
    next_step = db.query(WorkflowStep).filter(
        WorkflowStep.workflow_definition_id == instance.workflow_definition_id,
        WorkflowStep.step_order > current_step.step_order,
        WorkflowStep.is_active == True
    ).order_by(WorkflowStep.step_order).first()

    if not next_step:
        # No further steps -> complete workflow execution
        complete_workflow(db, instance_id)
        return None

    # Check for duplicate active tasks before spawning next task
    dup_task = db.query(WorkflowTask).filter(
        WorkflowTask.workflow_instance_id == instance_id,
        WorkflowTask.workflow_step_id == next_step.id,
        WorkflowTask.status.in_([WorkflowTaskStatus.pending.value, WorkflowTaskStatus.claimed.value]),
        WorkflowTask.is_active == True
    ).first()
    if dup_task:
        raise AppException("Duplicate active task exists for this step", status_code=400)

    try:
        # Create next step task
        new_task = create_task(
            db=db,
            instance_id=instance_id,
            schema=WorkflowTaskCreate(
                workflow_step_id=next_step.id,
                assigned_to_user_id=next_step.assigned_user_id,
                assigned_to_role=next_step.assigned_role
            ),
            assigned_by=instance.started_by
        )

        # Update current step marker
        instance.current_step_id = next_step.id
        db.commit()
        db.refresh(instance)
        return new_task
    except Exception:
        db.rollback()
        raise


def complete_workflow(db: Session, instance_id: int) -> WorkflowInstance:
    """
    Sets workflow status to completed, records completion timestamp,
    and clears current step reference.
    """
    instance = get_workflow_instance(db, instance_id)
    if not instance:
        raise AppException("Workflow instance not found", status_code=404)

    if instance.status != WorkflowInstanceStatus.in_progress.value:
        raise AppException("Workflow instance is not in progress", status_code=400)

    try:
        instance.status = WorkflowInstanceStatus.completed.value
        instance.completed_at = datetime.utcnow()
        instance.current_step_id = None
        if instance.submission:
            instance.submission.status = "completed"

        # Trigger Workflow Completed notification
        try:
            from app.services.notification_service import create_notification
            if instance.started_by:
                create_notification(
                    db,
                    user_id=instance.started_by,
                    title="Workflow Completed",
                    message=f"Your workflow instance has completed successfully."
                )
        except Exception as ne:
            print(f"Failed to create notification: {ne}")

        db.commit()
        db.refresh(instance)
        return instance
    except Exception:
        db.rollback()
        raise


def cancel_workflow(db: Session, instance_id: int) -> WorkflowInstance:
    """
    Cancels remaining active tasks under the instance, sets workflow status 
    to cancelled, and records cancellation timestamps.
    """
    instance = get_workflow_instance(db, instance_id)
    if not instance:
        raise AppException("Workflow instance not found", status_code=404)

    # Check already terminated
    if instance.status in [
        WorkflowInstanceStatus.completed.value,
        WorkflowInstanceStatus.rejected.value,
        WorkflowInstanceStatus.cancelled.value
    ]:
        raise AppException("Workflow instance is already terminated", status_code=400)

    try:
        # Cancel any active tasks linked to this instance
        active_tasks = db.query(WorkflowTask).filter(
            WorkflowTask.workflow_instance_id == instance_id,
            WorkflowTask.status.in_([WorkflowTaskStatus.pending.value, WorkflowTaskStatus.claimed.value])
        ).all()

        for task in active_tasks:
            task.status = WorkflowTaskStatus.cancelled.value
            task.completed_at = datetime.utcnow()

        instance.status = WorkflowInstanceStatus.cancelled.value
        instance.completed_at = datetime.utcnow()
        instance.current_step_id = None
        if instance.submission:
            instance.submission.status = "cancelled"

        db.commit()
        db.refresh(instance)
        return instance
    except Exception:
        db.rollback()
        raise


def get_current_step(db: Session, instance_id: int) -> WorkflowStep | None:
    """
    Retrieves the currently active step configurations.
    """
    instance = get_workflow_instance(db, instance_id)
    if not instance:
        raise AppException("Workflow instance not found", status_code=404)

    if not instance.current_step_id:
        return None

    return get_step(db, instance.current_step_id)
