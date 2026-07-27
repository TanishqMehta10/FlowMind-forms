from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.workflow import (
    WorkflowDefinitionCreate,
    WorkflowDefinitionUpdate,
    WorkflowDefinitionResponse,
)
from app.services.workflow_definition_service import (
    create_workflow_definition,
    get_workflow_definition,
    get_workflow_definitions_by_form,
    update_workflow_definition,
    delete_workflow_definition,
    set_default_workflow,
)
from app.exceptions.custom_exceptions import AppException

router = APIRouter(
    tags=["Workflow Definitions"]
)


@router.post("/forms/{form_id}/workflows", response_model=WorkflowDefinitionResponse, status_code=201)
def create_definition(
    form_id: int,
    payload: WorkflowDefinitionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Creates a new workflow definition version for a form.
    Requires JWT authentication.
    """
    return create_workflow_definition(db, form_id, payload)


@router.get("/forms/{form_id}/workflows", response_model=list[WorkflowDefinitionResponse])
def get_definitions_for_form(
    form_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Lists all active workflow definitions associated with a specific form ID.
    Requires JWT authentication.
    """
    return get_workflow_definitions_by_form(db, form_id)


@router.get("/workflows/{workflow_id}", response_model=WorkflowDefinitionResponse)
def get_definition_detail(
    workflow_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves the detailed configuration of an active workflow definition by ID.
    Requires JWT authentication.
    """
    workflow = get_workflow_definition(db, workflow_id)
    if not workflow:
        raise AppException("Workflow definition not found", status_code=404)
    return workflow


@router.put("/workflows/{workflow_id}", response_model=WorkflowDefinitionResponse)
def update_definition(
    workflow_id: int,
    payload: WorkflowDefinitionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Updates properties of an active workflow definition by ID.
    Requires JWT authentication.
    """
    return update_workflow_definition(db, workflow_id, payload)


@router.delete("/workflows/{workflow_id}")
def remove_definition(
    workflow_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Soft-deletes a workflow definition.
    Requires JWT authentication.
    """
    deleted = delete_workflow_definition(db, workflow_id)
    if not deleted:
        raise AppException("Workflow definition not found", status_code=404)
    return {"success": True}


@router.post("/workflows/{workflow_id}/set-default", response_model=WorkflowDefinitionResponse)
def set_default(
    workflow_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Sets a workflow definition as default for its form.
    Requires JWT authentication.
    """
    return set_default_workflow(db, workflow_id)
