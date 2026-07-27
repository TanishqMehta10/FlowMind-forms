from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional, List
from app.models.ai_audit import AIAuditEvent
from app.services.ai_engine.audit.schemas import AIAuditEventCreate

class AIAuditRepository:
    def __init__(self, db: Session):
        self.db = db

    def create_event(self, event_data: AIAuditEventCreate) -> AIAuditEvent:
        """Persists a new AI Audit Event in PostgreSQL."""
        db_event = AIAuditEvent(
            event_id=event_data.event_id,
            user_id=event_data.user_id,
            form_id=event_data.form_id,
            draft_version_id=event_data.draft_version_id,
            event_type=event_data.event_type,
            event_status=event_data.event_status,
            correlation_id=event_data.correlation_id,
            metadata_json=event_data.metadata_json
        )
        self.db.add(db_event)
        self.db.flush()  # Flushes to DB to obtain auto-increment ID
        return db_event

    def get_events(
        self,
        form_id: Optional[int] = None,
        user_id: Optional[int] = None,
        event_type: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        limit: int = 100,
        offset: int = 0
    ) -> List[AIAuditEvent]:
        """Queries and filters audit events based on specified criteria."""
        query = self.db.query(AIAuditEvent)

        if form_id is not None:
            query = query.filter(AIAuditEvent.form_id == form_id)
        if user_id is not None:
            query = query.filter(AIAuditEvent.user_id == user_id)
        if event_type is not None:
            query = query.filter(AIAuditEvent.event_type == event_type)
        if start_date is not None:
            query = query.filter(AIAuditEvent.timestamp >= start_date)
        if end_date is not None:
            query = query.filter(AIAuditEvent.timestamp <= end_date)

        return query.order_by(AIAuditEvent.timestamp.desc()).offset(offset).limit(limit).all()
