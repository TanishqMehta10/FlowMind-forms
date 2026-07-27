from sqlalchemy import Column, BigInteger, String, ForeignKey, TIMESTAMP, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.db.database import Base

class AIAuditEvent(Base):
    """
    SQLAlchemy model representing the ai_audit_events database table.
    Records every important event in the AI lifecycle (analysis, safety checks, fixes, rollbacks).
    """
    __tablename__ = "ai_audit_events"

    id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)
    event_id = Column(String(50), nullable=False, unique=True, index=True)
    timestamp = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    user_id = Column(BigInteger, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    form_id = Column(BigInteger, ForeignKey("forms.id", ondelete="CASCADE"), nullable=False)
    draft_version_id = Column(BigInteger, nullable=True)
    event_type = Column(String(50), nullable=False, index=True)
    event_status = Column(String(25), nullable=False)
    correlation_id = Column(String(50), nullable=False, index=True)
    metadata_json = Column(JSON, nullable=True)

    # Relationships
    user = relationship("User")
    form = relationship("Form")
