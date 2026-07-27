from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.services.analytics_service import (
    get_dashboard_analytics,
    get_form_analytics,
    get_submission_trends,
)

router = APIRouter(
    prefix="/analytics",
    tags=["Analytics"]
)


@router.get("/dashboard")
def read_dashboard_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Returns aggregated dashboard metrics including KPIs, Top 10 Forms, and trends.
    Requires JWT authentication.
    """
    return get_dashboard_analytics(db, current_user)


@router.get("/forms/{form_id}")
def read_form_analytics(
    form_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Returns detailed analytics for a specific form.
    Requires JWT authentication.
    """
    return get_form_analytics(db, form_id)


@router.get("/trend")
def read_submission_trends(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Returns submission and workflow trends grouped daily, weekly, and monthly.
    Requires JWT authentication.
    """
    return get_submission_trends(db)
