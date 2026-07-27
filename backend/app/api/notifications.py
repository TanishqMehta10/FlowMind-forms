from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.notification import NotificationResponse, MarkReadRequest
from app.schemas.common import PaginatedResponse
from app.services.notification_service import (
    get_user_notifications,
    mark_notifications_as_read,
)

router = APIRouter(
    prefix="/notifications",
    tags=["Notifications"]
)


@router.get("", response_model=PaginatedResponse[NotificationResponse])
def read_notifications(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieves the current user's notifications.
    Requires JWT authentication.
    """
    return get_user_notifications(
        db=db,
        user_id=current_user.id,
        page=page,
        limit=limit
    )


@router.post("/read")
def read_notifications_post(
    payload: MarkReadRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Marks the specified notifications as read.
    Requires JWT authentication.
    """
    success = mark_notifications_as_read(
        db=db,
        user_id=current_user.id,
        notification_ids=payload.notification_ids
    )
    return {"success": success}
