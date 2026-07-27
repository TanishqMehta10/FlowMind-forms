from datetime import datetime, timedelta
from sqlalchemy import func, or_, text
from sqlalchemy.orm import Session

from app.models.form import Form
from app.models.form_submission import FormSubmission
from app.models.workflow import WorkflowInstance, WorkflowTask, WorkflowAuditLog
from app.services.dashboard_service import get_my_dashboard


def get_dashboard_analytics(db: Session, user) -> dict:
    # 1. Reuse existing dashboard summary
    dash_summary = get_my_dashboard(db, user)

    # 2. Form statistics
    total_forms = db.query(func.count(Form.id)).scalar() or 0
    published_forms = db.query(func.count(Form.id)).filter(Form.is_public == True, Form.is_archived == False).scalar() or 0
    archived_forms = db.query(func.count(Form.id)).filter(Form.is_archived == True).scalar() or 0

    # 3. Submissions statistics
    total_submissions = db.query(func.count(FormSubmission.id)).scalar() or 0

    # 4. Workflow tasks status counts
    pending_tasks = db.query(func.count(WorkflowTask.id)).filter(WorkflowTask.status == "pending", WorkflowTask.is_active == True).scalar() or 0
    completed_tasks = db.query(func.count(WorkflowTask.id)).filter(WorkflowTask.status == "completed", WorkflowTask.is_active == True).scalar() or 0
    rejected_tasks = db.query(func.count(WorkflowTask.id)).filter(WorkflowTask.status == "rejected", WorkflowTask.is_active == True).scalar() or 0
    returned_tasks = db.query(func.count(WorkflowTask.id)).filter(WorkflowTask.status == "returned", WorkflowTask.is_active == True).scalar() or 0

    # 5. Workflow instances counts for completion / approval calculations
    completed_wf = db.query(func.count(WorkflowInstance.id)).filter(WorkflowInstance.status == "completed").scalar() or 0
    rejected_wf = db.query(func.count(WorkflowInstance.id)).filter(WorkflowInstance.status == "rejected").scalar() or 0
    total_wf = db.query(func.count(WorkflowInstance.id)).scalar() or 0

    completion_rate = (completed_wf / total_wf * 100) if total_wf > 0 else 0.0
    approval_rate = (completed_wf / (completed_wf + rejected_wf) * 100) if (completed_wf + rejected_wf) > 0 else 0.0

    # 6. Average completion / approval times (in seconds/hours)
    # Average completion time of workflows
    completed_instances = db.query(WorkflowInstance).filter(
        WorkflowInstance.status == "completed",
        WorkflowInstance.completed_at != None
    ).all()
    wf_times = [
        (w.completed_at - w.started_at).total_seconds()
        for w in completed_instances
        if w.completed_at and w.started_at
    ]
    avg_completion_time = (sum(wf_times) / len(wf_times)) if wf_times else 0.0

    # Average approval time of tasks
    completed_tasks_list = db.query(WorkflowTask).filter(
        WorkflowTask.status == "completed",
        WorkflowTask.completed_at != None
    ).all()
    task_times = [
        (t.completed_at - t.created_at).total_seconds()
        for t in completed_tasks_list
        if t.completed_at and t.created_at
    ]
    avg_approval_time = (sum(task_times) / len(task_times)) if task_times else 0.0

    # 7. Top 10 Forms
    top_forms_rows = (
        db.query(Form.id, Form.title, func.count(FormSubmission.id).label("submission_count"))
        .join(FormSubmission, FormSubmission.form_id == Form.id)
        .group_by(Form.id, Form.title)
        .order_by(text("submission_count DESC"))
        .limit(10)
        .all()
    )
    top_forms = [{"id": r.id, "title": r.title, "submission_count": r.submission_count} for r in top_forms_rows]

    # 8. Trends
    trends = get_submission_trends(db)

    return {
        "total_forms": total_forms,
        "published_forms": published_forms,
        "archived_forms": archived_forms,
        "total_submissions": total_submissions,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "rejected_tasks": rejected_tasks,
        "returned_tasks": returned_tasks,
        "completion_rate": completion_rate,
        "approval_rate": approval_rate,
        "avg_completion_time_seconds": avg_completion_time,
        "avg_approval_time_seconds": avg_approval_time,
        "top_forms": top_forms,
        "daily_trends": trends["daily"],
        "weekly_trends": trends["weekly"],
        "monthly_trends": trends["monthly"],
    }


def get_form_analytics(db: Session, form_id: int) -> dict:
    form = db.query(Form).filter(Form.id == form_id).first()
    if not form:
        raise AppException("Form not found", status_code=404)

    total_submissions = db.query(func.count(FormSubmission.id)).filter(FormSubmission.form_id == form_id).scalar() or 0

    # Workflow statistics
    completed_wf = db.query(func.count(WorkflowInstance.id)).join(WorkflowInstance.workflow_definition).filter(
        WorkflowInstance.status == "completed",
        WorkflowInstance.workflow_definition.has(form_id=form_id)
    ).scalar() or 0

    rejected_wf = db.query(func.count(WorkflowInstance.id)).join(WorkflowInstance.workflow_definition).filter(
        WorkflowInstance.status == "rejected",
        WorkflowInstance.workflow_definition.has(form_id=form_id)
    ).scalar() or 0

    total_wf = db.query(func.count(WorkflowInstance.id)).join(WorkflowInstance.workflow_definition).filter(
        WorkflowInstance.workflow_definition.has(form_id=form_id)
    ).scalar() or 0

    completion_rate = (completed_wf / total_wf * 100) if total_wf > 0 else 0.0

    # Average completion time
    completed_instances = db.query(WorkflowInstance).join(WorkflowInstance.workflow_definition).filter(
        WorkflowInstance.status == "completed",
        WorkflowInstance.completed_at != None,
        WorkflowInstance.workflow_definition.has(form_id=form_id)
    ).all()
    wf_times = [
        (w.completed_at - w.started_at).total_seconds()
        for w in completed_instances
        if w.completed_at and w.started_at
    ]
    avg_completion_time = (sum(wf_times) / len(wf_times)) if wf_times else 0.0

    pending_workflows = db.query(func.count(WorkflowInstance.id)).join(WorkflowInstance.workflow_definition).filter(
        WorkflowInstance.status.notin_(["completed", "rejected", "cancelled"]),
        WorkflowInstance.workflow_definition.has(form_id=form_id)
    ).scalar() or 0

    completed_workflows = completed_wf

    return {
        "form_id": form_id,
        "title": form.title,
        "published_status": "archived" if form.is_archived else ("published" if form.is_public else "draft"),
        "total_submissions": total_submissions,
        "completion_rate": completion_rate,
        "average_completion_time_seconds": avg_completion_time,
        "pending_workflows": pending_workflows,
        "completed_workflows": completed_workflows,
        "workflow_statistics": {
            "completed": completed_wf,
            "rejected": rejected_wf,
            "total": total_wf
        }
    }


def get_submission_trends(db: Session) -> dict:
    # Daily trend (last 30 days)
    daily_query = (
        db.query(
            func.date_trunc("day", FormSubmission.submitted_at).label("day"),
            func.count(FormSubmission.id).label("count")
        )
        .filter(FormSubmission.submitted_at >= datetime.utcnow() - timedelta(days=30))
        .group_by("day")
        .order_by("day")
        .all()
    )
    daily_trends = [{"date": r.day.strftime("%Y-%m-%d"), "count": r.count} for r in daily_query]

    # Weekly trend (last 8 weeks)
    weekly_query = (
        db.query(
            func.date_trunc("week", FormSubmission.submitted_at).label("week"),
            func.count(FormSubmission.id).label("count")
        )
        .filter(FormSubmission.submitted_at >= datetime.utcnow() - timedelta(weeks=8))
        .group_by("week")
        .order_by("week")
        .all()
    )
    weekly_trends = [{"date": r.week.strftime("%Y-W%W"), "count": r.count} for r in weekly_query]

    # Monthly trend (last 6 months)
    monthly_query = (
        db.query(
            func.date_trunc("month", FormSubmission.submitted_at).label("month"),
            func.count(FormSubmission.id).label("count")
        )
        .filter(FormSubmission.submitted_at >= datetime.utcnow() - timedelta(days=180))
        .group_by("month")
        .order_by("month")
        .all()
    )
    monthly_trends = [{"date": r.month.strftime("%Y-%m"), "count": r.count} for r in monthly_query]

    return {
        "daily": daily_trends,
        "weekly": weekly_trends,
        "monthly": monthly_trends
    }
