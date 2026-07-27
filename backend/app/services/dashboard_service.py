from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.models.workflow import WorkflowInstance, WorkflowTask, WorkflowAuditLog
from app.models.form_submission import FormSubmission
from app.models.form import Form
from app.models.user import User
from app.schemas.dashboard import (
    DashboardSummary,
    RecentSubmissionResponse,
    RecentActivityResponse,
)


def get_my_dashboard(db: Session, user: User) -> DashboardSummary:
    """
    Computes dashboard KPIs using aggregate SQL count queries.
    """
    total_active = db.query(func.count(WorkflowInstance.id)).filter(
        WorkflowInstance.status.notin_(["completed", "rejected", "cancelled"])
    ).scalar() or 0

    total_completed = db.query(func.count(WorkflowInstance.id)).filter(
        WorkflowInstance.status == "completed"
    ).scalar() or 0

    total_rejected = db.query(func.count(WorkflowInstance.id)).filter(
        WorkflowInstance.status == "rejected"
    ).scalar() or 0

    total_returned = db.query(func.count(WorkflowInstance.id)).filter(
        WorkflowInstance.status == "returned"
    ).scalar() or 0

    total_pending = db.query(func.count(WorkflowTask.id)).filter(
        WorkflowTask.status == "pending",
        WorkflowTask.is_active == True
    ).scalar() or 0

    total_claimed = db.query(func.count(WorkflowTask.id)).filter(
        WorkflowTask.status == "claimed",
        WorkflowTask.is_active == True
    ).scalar() or 0

    total_completed_tasks = db.query(func.count(WorkflowTask.id)).filter(
        WorkflowTask.status == "completed",
        WorkflowTask.is_active == True
    ).scalar() or 0

    # User's assigned or role queue count
    my_assigned = db.query(func.count(WorkflowTask.id)).filter(
        WorkflowTask.is_active == True,
        WorkflowTask.status.in_(["pending", "claimed"]),
        or_(
            WorkflowTask.assigned_to_user_id == user.id,
            WorkflowTask.assigned_to_role == user.role
        )
    ).scalar() or 0

    return DashboardSummary(
        total_active_workflows=total_active,
        total_completed_workflows=total_completed,
        total_rejected_workflows=total_rejected,
        total_returned_workflows=total_returned,
        total_pending_tasks=total_pending,
        total_claimed_tasks=total_claimed,
        total_completed_tasks=total_completed_tasks,
        my_assigned_tasks_count=my_assigned
    )


def get_my_pending_tasks(db: Session, user: User) -> list[WorkflowTask]:
    """
    Retrieves active tasks assigned to the user or their role.
    """
    return db.query(WorkflowTask).filter(
        WorkflowTask.is_active == True,
        WorkflowTask.status.in_(["pending", "claimed"]),
        or_(
            WorkflowTask.assigned_to_user_id == user.id,
            WorkflowTask.assigned_to_role == user.role
        )
    ).order_by(WorkflowTask.created_at.desc()).all()


def get_recent_submissions(db: Session) -> list[RecentSubmissionResponse]:
    """
    Retrieves recent form submissions joined with form titles in a single query.
    """
    rows = (
        db.query(
            FormSubmission.id,
            Form.title.label("form_title"),
            FormSubmission.submitted_at,
            FormSubmission.status
        )
        .join(Form, Form.id == FormSubmission.form_id)
        .order_by(FormSubmission.submitted_at.desc())
        .limit(10)
        .all()
    )

    return [
        RecentSubmissionResponse(
            id=row.id,
            form_title=row.form_title,
            submitted_at=row.submitted_at,
            status=row.status
        )
        for row in rows
    ]


def get_workflow_summary(db: Session) -> dict:
    """
    Exposes workflow status counts.
    """
    rows = db.query(
        WorkflowInstance.status,
        func.count(WorkflowInstance.id).label("count")
    ).group_by(WorkflowInstance.status).all()

    return {row.status: row.count for row in rows}


def get_submission_history(db: Session) -> list[RecentActivityResponse]:
    """
    Retrieves recent workflow audit activities.
    """
    rows = (
        db.query(
            WorkflowAuditLog.id,
            WorkflowAuditLog.workflow_instance_id,
            WorkflowAuditLog.action,
            func.concat(User.first_name, " ", User.last_name).label("actor_name"),
            WorkflowAuditLog.new_status,
            WorkflowAuditLog.created_at,
            WorkflowAuditLog.log_metadata
        )
        .outerjoin(User, User.id == WorkflowAuditLog.actor_id)
        .order_by(WorkflowAuditLog.created_at.desc())
        .limit(10)
        .all()
    )

    activities = []
    for row in rows:
        comments = None
        if row.log_metadata and isinstance(row.log_metadata, dict):
            comments = row.log_metadata.get("comments") or row.log_metadata.get("comment")

        activities.append(
            RecentActivityResponse(
                id=row.id,
                workflow_instance_id=row.workflow_instance_id,
                action=row.action,
                actor_name=row.actor_name if row.actor_name else "System",
                new_status=row.new_status,
                created_at=row.created_at,
                comments=comments
            )
        )

    return activities
