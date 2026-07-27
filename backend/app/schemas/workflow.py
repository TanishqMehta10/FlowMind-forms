from typing import Any
from datetime import datetime
from pydantic import BaseModel, Field
from app.constants.workflow_constants import (
    WorkflowStepType,
    WorkflowAssigneeType,
    WorkflowInstanceStatus,
    WorkflowTaskStatus,
)


class WorkflowDefinitionCreate(BaseModel):
    """
    Pydantic schema representing the request body to create a workflow definition.
    """
    name: str = Field(..., max_length=255)
    description: str | None = None
    version_number: int = Field(1, ge=1)
    is_default: bool = False


class WorkflowDefinitionUpdate(BaseModel):
    """
    Pydantic schema representing the request body to update a workflow definition.
    """
    name: str | None = Field(None, max_length=255)
    description: str | None = None
    is_active: bool | None = None


class WorkflowDefinitionResponse(BaseModel):
    """
    Pydantic schema representing a workflow definition response.
    """
    id: int
    form_id: int
    name: str
    description: str | None = None
    version_number: int
    is_default: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class WorkflowStepCreate(BaseModel):
    """
    Pydantic schema representing the request body to create a workflow step.
    """
    name: str = Field(..., max_length=255)
    step_order: int = Field(..., ge=1)
    step_type: WorkflowStepType
    assignee_type: WorkflowAssigneeType
    assigned_user_id: int | None = None
    assigned_role: str | None = Field(None, max_length=50)
    escalation_timeout_mins: int | None = Field(None, ge=1)


class WorkflowStepUpdate(BaseModel):
    """
    Pydantic schema representing the request body to update a workflow step.
    """
    name: str | None = Field(None, max_length=255)
    step_order: int | None = Field(None, ge=1)
    step_type: WorkflowStepType | None = None
    assignee_type: WorkflowAssigneeType | None = None
    assigned_user_id: int | None = None
    assigned_role: str | None = Field(None, max_length=50)
    escalation_timeout_mins: int | None = Field(None, ge=1)
    is_active: bool | None = None


class WorkflowStepResponse(BaseModel):
    """
    Pydantic schema representing a workflow step response.
    """
    id: int
    workflow_definition_id: int
    step_order: int
    name: str
    step_type: str
    assignee_type: str
    assigned_user_id: int | None = None
    assigned_role: str | None = None
    escalation_timeout_mins: int | None = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class WorkflowInstanceCreate(BaseModel):
    """
    Pydantic schema representing the request body to start a workflow instance.
    """
    workflow_definition_id: int | None = None


class WorkflowInstanceUpdate(BaseModel):
    """
    Pydantic schema representing the request body to update a workflow instance.
    """
    status: WorkflowInstanceStatus | None = None
    current_step_id: int | None = None


class WorkflowInstanceResponse(BaseModel):
    """
    Pydantic schema representing a workflow instance response.
    """
    id: int
    workflow_definition_id: int
    workflow_definition_version: int
    submission_id: int
    current_step_id: int | None = None
    status: str
    started_by: int | None = None
    started_at: datetime
    completed_at: datetime | None = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class WorkflowTaskCreate(BaseModel):
    """
    Pydantic schema representing the request body to create a workflow task.
    """
    workflow_step_id: int
    assigned_to_user_id: int | None = None
    assigned_to_role: str | None = Field(None, max_length=50)
    due_at: datetime | None = None


class WorkflowTaskUpdate(BaseModel):
    """
    Pydantic schema representing the request body to update a workflow task.
    """
    status: WorkflowTaskStatus | None = None
    comments: str | None = None
    claimed_by: int | None = None
    due_at: datetime | None = None


class WorkflowTaskResponse(BaseModel):
    """
    Pydantic schema representing a workflow task response.
    """
    id: int
    workflow_instance_id: int
    workflow_step_id: int
    assigned_to_user_id: int | None = None
    assigned_to_role: str | None = None
    assigned_by: int | None = None
    claimed_by: int | None = None
    status: str
    due_at: datetime | None = None
    completed_at: datetime | None = None
    comments: str | None = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TaskActionRequest(BaseModel):
    """
    Pydantic schema representing the request body to approve, reject, or return a task.
    """
    comments: str | None = None


class TaskCommentRequest(BaseModel):
    """
    Pydantic schema representing the request body to add a comment to a task.
    """
    comment: str = Field(..., min_length=1)


class WorkflowAuditLogResponse(BaseModel):
    id: int
    workflow_instance_id: int
    workflow_step_id: int | None
    task_id: int | None
    actor_id: int | None
    action: str
    previous_status: str | None
    new_status: str
    log_metadata: dict | None = None
    created_at: datetime

    class Config:
        from_attributes = True

