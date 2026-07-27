from sqlalchemy.orm import Session
from app.models.workflow import WorkflowDefinition
from app.models.form import Form
from app.schemas.workflow import WorkflowDefinitionCreate, WorkflowDefinitionUpdate
from app.exceptions.custom_exceptions import AppException


def create_workflow_definition(
    db: Session,
    form_id: int,
    schema: WorkflowDefinitionCreate
) -> WorkflowDefinition:
    """
    Creates a new workflow definition for a specific form.

    Validates:
    - Form exists.
    - Version number is unique per form.
    - Ensures only one active workflow definition can be set as default.
    """
    # 1. Validate form exists
    form = db.query(Form).filter(Form.id == form_id).first()
    if not form:
        raise AppException("Form not found", status_code=404)

    if form.is_archived:
        raise AppException("Archived forms cannot be edited", status_code=400)

    # 2. Enforce architectural invariant: At most ONE active WorkflowDefinition per Form.
    # If one already exists, return it instead of creating a duplicate (UPSERT behavior).
    existing_active = db.query(WorkflowDefinition).filter(
        WorkflowDefinition.form_id == form_id,
        WorkflowDefinition.is_active == True
    ).order_by(WorkflowDefinition.id.desc()).first()
    
    if existing_active:
        return existing_active

    # 3. Determine next version number
    from sqlalchemy import func
    max_version = db.query(func.max(WorkflowDefinition.version_number)).filter(
        WorkflowDefinition.form_id == form_id
    ).scalar() or 0
    version_to_use = max_version + 1

    try:
        # 3. If setting as default, disable default flag on other versions of this form
        if schema.is_default:
            db.query(WorkflowDefinition).filter(
                WorkflowDefinition.form_id == form_id,
                WorkflowDefinition.is_active == True
            ).update(
                {WorkflowDefinition.is_default: False},
                synchronize_session=False
            )

        workflow = WorkflowDefinition(
            form_id=form_id,
            name=schema.name,
            description=schema.description,
            version_number=version_to_use,
            is_default=schema.is_default,
            is_active=True
        )
        db.add(workflow)
        db.commit()
        db.refresh(workflow)
        return workflow
    except Exception:
        db.rollback()
        raise


def get_workflow_definition(db: Session, workflow_id: int) -> WorkflowDefinition | None:
    """
    Retrieves an active workflow definition by ID.
    """
    return db.query(WorkflowDefinition).filter(
        WorkflowDefinition.id == workflow_id,
        WorkflowDefinition.is_active == True
    ).first()


def get_workflow_definitions_by_form(db: Session, form_id: int) -> list[WorkflowDefinition]:
    """
    Retrieves all active workflow definitions associated with a form.
    """
    return db.query(WorkflowDefinition).filter(
        WorkflowDefinition.form_id == form_id,
        WorkflowDefinition.is_active == True
    ).order_by(WorkflowDefinition.version_number).all()


def update_workflow_definition(
    db: Session,
    workflow_id: int,
    schema: WorkflowDefinitionUpdate
) -> WorkflowDefinition:
    """
    Updates an existing active workflow definition.
    """
    workflow = db.query(WorkflowDefinition).filter(
        WorkflowDefinition.id == workflow_id,
        WorkflowDefinition.is_active == True
    ).first()

    if not workflow:
        raise AppException("Workflow definition not found", status_code=404)

    form = db.query(Form).filter(Form.id == workflow.form_id).first()
    if form and form.is_archived:
        raise AppException("Archived forms cannot be edited", status_code=400)

    try:
        if schema.name is not None:
            workflow.name = schema.name
        if schema.description is not None:
            workflow.description = schema.description
        if schema.is_active is not None:
            workflow.is_active = schema.is_active

        db.commit()
        db.refresh(workflow)
        return workflow
    except Exception:
        db.rollback()
        raise


def delete_workflow_definition(db: Session, workflow_id: int) -> bool:
    """
    Soft-deletes a workflow definition.
    """
    workflow = db.query(WorkflowDefinition).filter(
        WorkflowDefinition.id == workflow_id,
        WorkflowDefinition.is_active == True
    ).first()

    if not workflow:
        return False

    form = db.query(Form).filter(Form.id == workflow.form_id).first()
    if form and form.is_archived:
        raise AppException("Archived forms cannot be edited", status_code=400)

    try:
        workflow.is_active = False
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise


def set_default_workflow(db: Session, workflow_id: int) -> WorkflowDefinition:
    """
    Sets a workflow definition as the default for its associated form.
    Disables default flags on all other workflows for the same form.
    """
    workflow = db.query(WorkflowDefinition).filter(
        WorkflowDefinition.id == workflow_id,
        WorkflowDefinition.is_active == True
    ).first()

    if not workflow:
        raise AppException("Workflow definition not found", status_code=404)

    form = db.query(Form).filter(Form.id == workflow.form_id).first()
    if form and form.is_archived:
        raise AppException("Archived forms cannot be edited", status_code=400)

    try:
        db.query(WorkflowDefinition).filter(
            WorkflowDefinition.form_id == workflow.form_id,
            WorkflowDefinition.is_active == True
        ).update(
            {WorkflowDefinition.is_default: False},
            synchronize_session=False
        )

        workflow.is_default = True
        db.commit()
        db.refresh(workflow)
        return workflow
    except Exception:
        db.rollback()
        raise
