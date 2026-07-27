import logging
from sqlalchemy.orm import Session
from typing import Optional, Dict, Any

from app.services.ai_engine.telemetry.events import AIMetricName
from app.services.ai_engine.telemetry.collector import AITelemetryCollector

logger = logging.getLogger("AI_TELEMETRY")

class AITelemetryManager:
    def __init__(self, db: Optional[Session]):
        self.db = db
        self.collector = AITelemetryCollector(db) if db is not None else None

    def record_latency(
        self,
        name: AIMetricName,
        duration_ms: float,
        form_id: Optional[int] = None,
        metadata: Optional[Dict[str, Any]] = None
    ):
        """Records latency metric safely. Never raises exceptions."""
        if not self.collector:
            return
        try:
            self.collector.record_latency(name, duration_ms, form_id, metadata)
        except Exception as e:
            logger.warning(f"TELEMETRY-FAILURE: Failed to record latency metric '{name}': {str(e)}")

    def record_tokens(
        self,
        prompt_tokens: int,
        completion_tokens: int,
        model_name: str,
        provider_name: str,
        form_id: Optional[int] = None
    ):
        """Records token metrics safely. Never raises exceptions."""
        if not self.collector:
            return
        try:
            self.collector.record_tokens(prompt_tokens, completion_tokens, model_name, provider_name, form_id)
        except Exception as e:
            logger.warning(f"TELEMETRY-FAILURE: Failed to record token counts: {str(e)}")

    def record_usage(
        self,
        name: AIMetricName,
        value: float = 1.0,
        form_id: Optional[int] = None,
        metadata: Optional[Dict[str, Any]] = None
    ):
        """Records usage counts safely. Never raises exceptions."""
        if not self.collector:
            return
        try:
            self.collector.record_usage(name, value, form_id, metadata)
        except Exception as e:
            logger.warning(f"TELEMETRY-FAILURE: Failed to record usage counter '{name}': {str(e)}")
            
    def record_error(
        self,
        error_type: AIMetricName,
        form_id: Optional[int] = None,
        metadata: Optional[Dict[str, Any]] = None
    ):
        """Funnels error and health incidents to standard usage metrics."""
        self.record_usage(AIMetricName.COUNT_ERROR, 1.0, form_id, metadata)
        self.record_usage(error_type, 1.0, form_id, metadata)
