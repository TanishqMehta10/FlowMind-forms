from sqlalchemy import Column, BigInteger, String, ForeignKey, TIMESTAMP, Float, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.db.database import Base

class AITelemetryMetric(Base):
    """
    SQLAlchemy model representing the ai_telemetry_metrics database table.
    Tracks latency, token usage, error counters, and execution parameters.
    """
    __tablename__ = "ai_telemetry_metrics"

    id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)
    timestamp = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    metric_name = Column(String(100), nullable=False, index=True)
    metric_value = Column(Float, nullable=False)
    form_id = Column(BigInteger, ForeignKey("forms.id", ondelete="SET NULL"), nullable=True)
    metadata_json = Column(JSON, nullable=True)

    # Relationships
    form = relationship("Form")
