from enum import Enum


class WorkflowStepType(str, Enum):
    """
    Enum representing the supported step execution types.
    """
    approval = "approval"
    task = "task"
    email = "email"
    webhook = "webhook"


class WorkflowAssigneeType(str, Enum):
    """
    Enum representing the assignment target categories.
    """
    user = "user"
    role = "role"
    dynamic_manager = "dynamic_manager"
    none = "none"


class WorkflowInstanceStatus(str, Enum):
    """
    Enum representing the current workflow execution status.
    """
    submitted = "submitted"
    pending = "pending"
    in_progress = "in_progress"
    approved = "approved"
    rejected = "rejected"
    returned = "returned"
    cancelled = "cancelled"
    completed = "completed"


class WorkflowTaskStatus(str, Enum):
    """
    Enum representing the current workflow task status.
    """
    pending = "pending"
    claimed = "claimed"
    completed = "completed"
    rejected = "rejected"
    cancelled = "cancelled"
