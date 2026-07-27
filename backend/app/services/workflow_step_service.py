from sqlalchemy.orm import Session
from app.models.workflow import WorkflowDefinition, WorkflowStep
from app.models.user import User
from app.schemas.workflow import WorkflowStepCreate, WorkflowStepUpdate
from app.exceptions.custom_exceptions import AppException


def validate_step_config(db: Session, assignee_type: str, assigned_user_id: int | None, assigned_role: str | None):
    """
    Validates that assignee configurations match assignee type requirements.
    """
    if assignee_type == "user":
        if assigned_user_id is None:
            raise AppException("User ID is required when assignee type is user", status_code=400)
        # Check user exists
        user_exists = db.query(User).filter(User.id == assigned_user_id).first()
        if not user_exists:
            raise AppException("Assigned user not found", status_code=400)

    elif assignee_type == "role":
        if not assigned_role or not assigned_role.strip():
            raise AppException("Role is required when assignee type is role", status_code=400)

    elif assignee_type == "dynamic_manager":
        if assigned_user_id is not None:
            raise AppException("Dynamic manager cannot have a hardcoded user assigned", status_code=400)


def create_step(
    db: Session,
    workflow_id: int,
    schema: WorkflowStepCreate
) -> WorkflowStep:
    """
    Creates a new workflow step under the specified workflow definition ID.

    Validates:
    - Workflow definition exists.
    - Step order is unique inside this workflow.
    - Assignee type matching requirements are fully satisfied.
    """
    # 1. Validate workflow definition exists
    workflow = db.query(WorkflowDefinition).filter(
        WorkflowDefinition.id == workflow_id,
        WorkflowDefinition.is_active == True
    ).first()
    if not workflow:
        raise AppException("Workflow definition not found", status_code=404)

    from app.models.form import Form
    form = db.query(Form).filter(Form.id == workflow.form_id).first()
    if form and form.is_archived:
        raise AppException("Archived forms cannot be edited", status_code=400)

    # 2. Validate step order uniqueness
    existing_order = db.query(WorkflowStep).filter(
        WorkflowStep.workflow_definition_id == workflow_id,
        WorkflowStep.step_order == schema.step_order,
        WorkflowStep.is_active == True
    ).first()
    if existing_order:
        raise AppException("Step order already exists in this workflow", status_code=400)

    # 3. Validate assignee type configuration
    validate_step_config(db, schema.assignee_type.value, schema.assigned_user_id, schema.assigned_role)

    try:
        step = WorkflowStep(
            workflow_definition_id=workflow_id,
            step_order=schema.step_order,
            name=schema.name,
            step_type=schema.step_type.value,
            assignee_type=schema.assignee_type.value,
            assigned_user_id=schema.assigned_user_id if schema.assignee_type.value == "user" else None,
            assigned_role=schema.assigned_role if schema.assignee_type.value == "role" else None,
            escalation_timeout_mins=schema.escalation_timeout_mins,
            is_active=True
        )
        db.add(step)
        db.commit()
        db.refresh(step)
        return step
    except Exception:
        db.rollback()
        raise


def get_step(db: Session, step_id: int) -> WorkflowStep | None:
    """
    Retrieves an active workflow step by ID.
    """
    return db.query(WorkflowStep).filter(
        WorkflowStep.id == step_id,
        WorkflowStep.is_active == True
    ).first()


def get_steps_by_workflow(db: Session, workflow_id: int) -> list[WorkflowStep]:
    """
    Lists all active steps in a workflow, sorted by step_order.
    """
    return db.query(WorkflowStep).filter(
        WorkflowStep.workflow_definition_id == workflow_id,
        WorkflowStep.is_active == True
    ).order_by(WorkflowStep.step_order).all()


def update_step(
    db: Session,
    step_id: int,
    schema: WorkflowStepUpdate
) -> WorkflowStep:
    """
    Updates properties of an active workflow step.
    """
    step = db.query(WorkflowStep).filter(
        WorkflowStep.id == step_id,
        WorkflowStep.is_active == True
    ).first()
    if not step:
        raise AppException("Workflow step not found", status_code=404)

    from app.models.form import Form
    workflow = db.query(WorkflowDefinition).filter(WorkflowDefinition.id == step.workflow_definition_id).first()
    if workflow:
        form = db.query(Form).filter(Form.id == workflow.form_id).first()
        if form and form.is_archived:
            raise AppException("Archived forms cannot be edited", status_code=400)

    # 1. Validate step order uniqueness if order is changing
    if schema.step_order is not None and schema.step_order != step.step_order:
        existing_order = db.query(WorkflowStep).filter(
            WorkflowStep.workflow_definition_id == step.workflow_definition_id,
            WorkflowStep.step_order == schema.step_order,
            WorkflowStep.is_active == True,
            WorkflowStep.id != step_id
        ).first()
        if existing_order:
            raise AppException("Step order already exists in this workflow", status_code=400)

    # 2. Check assignee changes
    next_assignee_type = schema.assignee_type.value if schema.assignee_type is not None else step.assignee_type
    
    # If assigned_user_id is not passed, use current value unless assignee_type is changing from user
    if schema.assigned_user_id is not None:
        next_user_id = schema.assigned_user_id
    else:
        next_user_id = step.assigned_user_id if next_assignee_type == "user" else None

    # If assigned_role is not passed, use current value unless assignee_type is changing from role
    if schema.assigned_role is not None:
        next_role = schema.assigned_role
    else:
        next_role = step.assigned_role if next_assignee_type == "role" else None

    validate_step_config(db, next_assignee_type, next_user_id, next_role)

    try:
        if schema.name is not None:
            step.name = schema.name
        if schema.step_order is not None:
            step.step_order = schema.step_order
        if schema.step_type is not None:
            step.step_type = schema.step_type.value
        
        if schema.assignee_type is not None:
            step.assignee_type = schema.assignee_type.value
            
        step.assigned_user_id = next_user_id
        step.assigned_role = next_role

        if schema.escalation_timeout_mins is not None:
            step.escalation_timeout_mins = schema.escalation_timeout_mins
        if schema.is_active is not None:
            step.is_active = schema.is_active

        db.commit()
        db.refresh(step)
        return step
    except Exception:
        db.rollback()
        raise


def delete_step(db: Session, step_id: int) -> bool:
    """
    Soft-deletes a workflow step.
    """
    step = db.query(WorkflowStep).filter(
        WorkflowStep.id == step_id,
        WorkflowStep.is_active == True
    ).first()
    if not step:
        return False

    from app.models.form import Form
    workflow = db.query(WorkflowDefinition).filter(WorkflowDefinition.id == step.workflow_definition_id).first()
    if workflow:
        form = db.query(Form).filter(Form.id == workflow.form_id).first()
        if form and form.is_archived:
            raise AppException("Archived forms cannot be edited", status_code=400)

    try:
        step.is_active = False
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise
