from datetime import datetime
from sqlalchemy.orm import Session

from app.models.workflow import WorkflowDefinition, WorkflowStep, WorkflowInstance
from app.models.form_submission import FormSubmission
from app.schemas.workflow import WorkflowInstanceCreate, WorkflowInstanceUpdate
from app.exceptions.custom_exceptions import AppException


def create_workflow_instance(
    db: Session,
    submission_id: int,
    schema: WorkflowInstanceCreate,
    started_by: int | None = None
) -> WorkflowInstance:
    """
    Spawns a new workflow instance for a given form submission.

    Validates:
    - Form submission exists.
    - No active workflow instance already exists for this submission.
    - Selected workflow definition exists and is active.
    - If no workflow ID is provided, automatically locates the default active workflow for the form.
    """
    # 1. Validate submission exists
    submission = db.query(FormSubmission).filter(FormSubmission.id == submission_id).first()
    if not submission:
        raise AppException("Submission not found", status_code=404)

    # 2. Validate no active workflow instance exists for this submission
    active_instance = db.query(WorkflowInstance).filter(
        WorkflowInstance.submission_id == submission_id,
        WorkflowInstance.status.notin_(["completed", "rejected", "cancelled"])
    ).first()
    if active_instance:
        raise AppException(
            "Active workflow instance already exists for this submission",
            status_code=400
        )

    # 3. Select active workflow definition version
    if schema.workflow_definition_id is not None:
        workflow = db.query(WorkflowDefinition).filter(
            WorkflowDefinition.id == schema.workflow_definition_id,
            WorkflowDefinition.is_active == True
        ).first()
        if not workflow:
            raise AppException("Workflow definition not found or inactive", status_code=404)
    else:
        # Find active workflow definition for the form (prioritize default)
        workflow = db.query(WorkflowDefinition).filter(
            WorkflowDefinition.form_id == submission.form_id,
            WorkflowDefinition.is_active == True
        ).order_by(WorkflowDefinition.is_default.desc(), WorkflowDefinition.version_number.desc()).first()
        if not workflow:
            raise AppException(
                "No active workflow definition found for this form",
                status_code=404
            )

    # 4. Find the first step (if configured)
    first_step = db.query(WorkflowStep).filter(
        WorkflowStep.workflow_definition_id == workflow.id,
        WorkflowStep.is_active == True
    ).order_by(WorkflowStep.step_order).first()

    try:
        instance = WorkflowInstance(
            workflow_definition_id=workflow.id,
            workflow_definition_version=workflow.version_number,
            submission_id=submission_id,
            current_step_id=first_step.id if first_step else None,
            status="pending",
            started_by=started_by,
            started_at=datetime.utcnow()
        )
        db.add(instance)
        db.commit()
        db.refresh(instance)
        return instance
    except Exception:
        db.rollback()
        raise


def get_workflow_instance(db: Session, instance_id: int) -> WorkflowInstance | None:
    """
    Retrieves a workflow instance by ID.
    """
    return db.query(WorkflowInstance).filter(WorkflowInstance.id == instance_id).first()


def get_instances_by_submission(db: Session, submission_id: int) -> list[WorkflowInstance]:
    """
    Retrieves all workflow instances associated with a submission.
    """
    return db.query(WorkflowInstance).filter(
        WorkflowInstance.submission_id == submission_id
    ).order_by(WorkflowInstance.started_at.desc()).all()


def get_active_instance(db: Session, submission_id: int) -> WorkflowInstance | None:
    """
    Retrieves the currently active workflow instance for a submission.
    """
    return db.query(WorkflowInstance).filter(
        WorkflowInstance.submission_id == submission_id,
        WorkflowInstance.status.notin_(["completed", "rejected", "cancelled"])
    ).first()


def update_workflow_instance_status(
    db: Session,
    instance_id: int,
    schema: WorkflowInstanceUpdate
) -> WorkflowInstance:
    """
    Updates the status or current step of a workflow instance.
    Sets completed_at timestamp if final status is reached.
    """
    instance = db.query(WorkflowInstance).filter(WorkflowInstance.id == instance_id).first()
    if not instance:
        raise AppException("Workflow instance not found", status_code=404)

    try:
        if schema.status is not None:
            instance.status = schema.status.value
            if schema.status.value in ["completed", "rejected", "cancelled"]:
                instance.completed_at = datetime.utcnow()
        
        if schema.current_step_id is not None:
            instance.current_step_id = schema.current_step_id

        db.commit()
        db.refresh(instance)
        return instance
    except Exception:
        db.rollback()
        raise


def get_all_workflow_instances(
    db: Session,
    page: int = 1,
    limit: int = 10,
    status: str | None = None,
    sort: str | None = None,
    from_date: datetime | None = None,
    to_date: datetime | None = None
) -> dict:
    query = db.query(WorkflowInstance)
    if status:
        query = query.filter(WorkflowInstance.status == status)
    if from_date:
        query = query.filter(WorkflowInstance.created_at >= from_date)
    if to_date:
        query = query.filter(WorkflowInstance.created_at <= to_date)

    if sort:
        col, order = sort.split("_") if "_" in sort else (sort, "asc")
        attr = getattr(WorkflowInstance, col, None)
        if attr:
            query = query.order_by(attr.desc() if order == "desc" else attr.asc())
    else:
        query = query.order_by(WorkflowInstance.started_at.desc())

    total = query.count()
    offset = (page - 1) * limit
    items = query.offset(offset).limit(limit).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit
    }

