from sqlalchemy.orm import Session
from app.models.notification import Notification


def create_notification(db: Session, user_id: int | None, title: str, message: str) -> Notification:
    """
    Creates and saves a notification.
    """
    db_notif = Notification(
        user_id=user_id,
        title=title,
        message=message,
        is_read=False
    )
    try:
        db.add(db_notif)
        db.flush()
        db.refresh(db_notif)
        return db_notif
    except Exception:
        raise


def get_user_notifications(
    db: Session,
    user_id: int,
    page: int = 1,
    limit: int = 20
) -> dict:
    """
    Retrieves user's notifications sorted by creation date.
    """
    query = db.query(Notification).filter(Notification.user_id == user_id)
    total = query.count()
    offset = (page - 1) * limit
    items = query.order_by(Notification.created_at.desc()).offset(offset).limit(limit).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit
    }


def mark_notifications_as_read(db: Session, user_id: int, notification_ids: list[int]) -> bool:
    """
    Marks selected notifications as read for the user.
    """
    try:
        db.query(Notification).filter(
            Notification.id.in_(notification_ids),
            Notification.user_id == user_id
        ).update({"is_read": True}, synchronize_session=False)
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise
