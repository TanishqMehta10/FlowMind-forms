import uuid
from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session

from app.services.ai_engine.audit.events import AIAuditEventType
from app.services.ai_engine.audit.schemas import AIAuditEventCreate
from app.services.ai_engine.audit.repository import AIAuditRepository
from app.services.ai_engine.audit.logger import AIAuditLogger
from app.services.ai_engine.audit.serializers import AIAuditSerializer

class AIAuditManager:
    def __init__(self, db: Session):
        self.db = db
        self.repository = AIAuditRepository(db)

    def log_event(
        self,
        form_id: int,
        event_type: AIAuditEventType,
        event_status: str,
        correlation_id: str,
        user_id: Optional[int] = None,
        draft_version_id: Optional[int] = None,
        metadata_payload: Optional[Any] = None
    ) -> Optional[str]:
        """
        Logs an AI event. Guaranteed to NEVER raise exceptions.
        If PostgreSQL insertion fails, it falls back to standard logfiles/console logging.
        """
        event_id = f"evt_{uuid.uuid4().hex[:12]}"
        
        # Serialize metadata safely
        safe_meta = AIAuditSerializer.serialize_metadata(metadata_payload)
        
        event_payload = {
            "event_id": event_id,
            "user_id": user_id,
            "form_id": form_id,
            "draft_version_id": draft_version_id,
            "event_type": event_type.value if hasattr(event_type, 'value') else str(event_type),
            "event_status": event_status,
            "correlation_id": correlation_id,
            "metadata_json": safe_meta
        }

        try:
            # 1. Attempt database write
            schema_data = AIAuditEventCreate(**event_payload)
            self.repository.create_event(schema_data)
            
            # Log successful write info
            AIAuditLogger.log_event_info(
                event_type=event_payload["event_type"],
                status=event_status,
                correlation_id=correlation_id,
                form_id=form_id,
                details=safe_meta
            )
            return event_id
        except Exception as db_err:
            # 2. Failure Isolation: Catch any DB or schema issues, redirect to fallback logs
            try:
                AIAuditLogger.log_fallback(event_payload, str(db_err))
            except Exception:
                # Absolute last-resort print in case logging system fails too
                print(f"CRITICAL AUDIT FAILURE: {str(db_err)} | Payload: {event_payload}")
            return event_id
