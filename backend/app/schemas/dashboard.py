from datetime import datetime
from pydantic import BaseModel


class DashboardSummary(BaseModel):
    """
    Pydantic schema representing the complete dashboard metrics.
    """
    total_active_workflows: int
    total_completed_workflows: int
    total_rejected_workflows: int
    total_returned_workflows: int
    total_pending_tasks: int
    total_claimed_tasks: int
    total_completed_tasks: int
    my_assigned_tasks_count: int


class RecentSubmissionResponse(BaseModel):
    """
    Pydantic schema representing a recently submitted form.
    """
    id: int
    form_title: str
    submitted_at: datetime
    status: str

    class Config:
        from_attributes = True


class RecentActivityResponse(BaseModel):
    """
    Pydantic schema representing a recent workflow audit log activity.
    """
    id: int
    workflow_instance_id: int
    action: str
    actor_name: str | None = None
    new_status: str
    created_at: datetime
    comments: str | None = None
