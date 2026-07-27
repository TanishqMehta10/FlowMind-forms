from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime
from typing import Optional, List, Dict, Any
from app.models.ai_telemetry import AITelemetryMetric
from app.services.ai_engine.telemetry.schemas import AITelemetryMetricCreate

class AITelemetryRepository:
    def __init__(self, db: Session):
        self.db = db

    def save_metric(self, metric_data: AITelemetryMetricCreate) -> AITelemetryMetric:
        """Persists a telemetry metric event in PostgreSQL."""
        db_metric = AITelemetryMetric(
            metric_name=metric_data.metric_name,
            metric_value=metric_data.metric_value,
            form_id=metric_data.form_id,
            metadata_json=metric_data.metadata_json
        )
        self.db.add(db_metric)
        self.db.flush()
        return db_metric

    def get_metrics(
        self,
        metric_name: Optional[str] = None,
        form_id: Optional[int] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        limit: int = 1000
    ) -> List[AITelemetryMetric]:
        """Retrieves raw metric records matching the filters."""
        query = self.db.query(AITelemetryMetric)

        if metric_name is not None:
            query = query.filter(AITelemetryMetric.metric_name == metric_name)
        if form_id is not None:
            query = query.filter(AITelemetryMetric.form_id == form_id)
        if start_date is not None:
            query = query.filter(AITelemetryMetric.timestamp >= start_date)
        if end_date is not None:
            query = query.filter(AITelemetryMetric.timestamp <= end_date)

        return query.order_by(AITelemetryMetric.timestamp.desc()).limit(limit).all()

    def get_average_value(
        self,
        metric_name: str,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        form_id: Optional[int] = None
    ) -> float:
        """Computes the average value of a given metric over a time range."""
        query = self.db.query(func.avg(AITelemetryMetric.metric_value)).filter(AITelemetryMetric.metric_name == metric_name)

        if form_id is not None:
            query = query.filter(AITelemetryMetric.form_id == form_id)
        if start_date is not None:
            query = query.filter(AITelemetryMetric.timestamp >= start_date)
        if end_date is not None:
            query = query.filter(AITelemetryMetric.timestamp <= end_date)

        result = query.scalar()
        return float(result) if result is not None else 0.0

    def get_sum_value(
        self,
        metric_name: str,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        form_id: Optional[int] = None
    ) -> float:
        """Computes the sum of values of a given metric over a time range."""
        query = self.db.query(func.sum(AITelemetryMetric.metric_value)).filter(AITelemetryMetric.metric_name == metric_name)

        if form_id is not None:
            query = query.filter(AITelemetryMetric.form_id == form_id)
        if start_date is not None:
            query = query.filter(AITelemetryMetric.timestamp >= start_date)
        if end_date is not None:
            query = query.filter(AITelemetryMetric.timestamp <= end_date)

        result = query.scalar()
        return float(result) if result is not None else 0.0
