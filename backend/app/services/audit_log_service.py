from datetime import datetime
from sqlalchemy import or_, func, cast, String
from sqlalchemy.orm import Session, selectinload

from app.models.workflow import WorkflowAuditLog, WorkflowInstance
from app.models.user import User


def get_all_audit_logs(
    db: Session,
    page: int = 1,
    limit: int = 10,
    actor_id: int | None = None,
    action: str | None = None,
    from_date: datetime | None = None,
    to_date: datetime | None = None,
    search: str | None = None
) -> dict:
    query = db.query(WorkflowAuditLog).options(
        selectinload(WorkflowAuditLog.actor),
        selectinload(WorkflowAuditLog.workflow_instance),
        selectinload(WorkflowAuditLog.workflow_step),
        selectinload(WorkflowAuditLog.task)
    )

    if actor_id:
        query = query.filter(WorkflowAuditLog.actor_id == actor_id)

    if action:
        query = query.filter(WorkflowAuditLog.action.ilike(f"%{action}%"))

    if from_date:
        query = query.filter(WorkflowAuditLog.created_at >= from_date)
    if to_date:
        query = query.filter(WorkflowAuditLog.created_at <= to_date)

    if search:
        # Search inside action or metadata fields
        query = query.filter(
            or_(
                WorkflowAuditLog.action.ilike(f"%{search}%"),
                WorkflowAuditLog.previous_status.ilike(f"%{search}%"),
                WorkflowAuditLog.new_status.ilike(f"%{search}%"),
                # JSONB comments search:
                cast(WorkflowAuditLog.log_metadata, String).ilike(f"%{search}%")
            )
        )

    query = query.order_by(WorkflowAuditLog.created_at.desc())

    total = query.count()
    offset = (page - 1) * limit
    items = query.offset(offset).limit(limit).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit
    }


def get_audit_logs_by_workflow(
    db: Session,
    workflow_instance_id: int,
    page: int = 1,
    limit: int = 10
) -> dict:
    query = (
        db.query(WorkflowAuditLog)
        .options(
            selectinload(WorkflowAuditLog.actor),
            selectinload(WorkflowAuditLog.workflow_step),
            selectinload(WorkflowAuditLog.task)
        )
        .filter(WorkflowAuditLog.workflow_instance_id == workflow_instance_id)
        .order_by(WorkflowAuditLog.created_at.desc())
    )

    total = query.count()
    offset = (page - 1) * limit
    items = query.offset(offset).limit(limit).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit
    }


def get_audit_logs_by_submission(
    db: Session,
    submission_id: int,
    page: int = 1,
    limit: int = 10
) -> dict:
    query = (
        db.query(WorkflowAuditLog)
        .join(WorkflowInstance, WorkflowInstance.id == WorkflowAuditLog.workflow_instance_id)
        .options(
            selectinload(WorkflowAuditLog.actor),
            selectinload(WorkflowAuditLog.workflow_step),
            selectinload(WorkflowAuditLog.task)
        )
        .filter(WorkflowInstance.submission_id == submission_id)
        .order_by(WorkflowAuditLog.created_at.desc())
    )

    total = query.count()
    offset = (page - 1) * limit
    items = query.offset(offset).limit(limit).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit
    }
