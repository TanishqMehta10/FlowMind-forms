from sqlalchemy.orm import Session
from typing import Optional, Dict, Any
from app.services.ai_engine.telemetry.events import AIMetricName
from app.services.ai_engine.telemetry.schemas import AITelemetryMetricCreate
from app.services.ai_engine.telemetry.repository import AITelemetryRepository

class AITelemetryCollector:
    def __init__(self, db: Session):
        self.db = db
        self.repository = AITelemetryRepository(db)

    def record_latency(
        self,
        name: AIMetricName,
        duration_ms: float,
        form_id: Optional[int] = None,
        metadata: Optional[Dict[str, Any]] = None
    ):
        """Records a timing/latency measurement in milliseconds."""
        self.repository.save_metric(AITelemetryMetricCreate(
            metric_name=name.value if hasattr(name, 'value') else str(name),
            metric_value=duration_ms,
            form_id=form_id,
            metadata_json=metadata
        ))

    def record_tokens(
        self,
        prompt_tokens: int,
        completion_tokens: int,
        model_name: str,
        provider_name: str,
        form_id: Optional[int] = None
    ):
        """Records prompt, completion, total token usage, and estimates cost."""
        total_tokens = prompt_tokens + completion_tokens
        
        # Simple pricing model heuristic (e.g. $15.0 per million input, $60.0 per million output)
        estimated_cost = (prompt_tokens * 15.0 / 1_000_000) + (completion_tokens * 60.0 / 1_000_000)
        
        meta = {
            "model": model_name,
            "provider": provider_name
        }

        self.repository.save_metric(AITelemetryMetricCreate(
            metric_name=AIMetricName.TOKENS_PROMPT.value,
            metric_value=float(prompt_tokens),
            form_id=form_id,
            metadata_json=meta
        ))
        self.repository.save_metric(AITelemetryMetricCreate(
            metric_name=AIMetricName.TOKENS_COMPLETION.value,
            metric_value=float(completion_tokens),
            form_id=form_id,
            metadata_json=meta
        ))
        self.repository.save_metric(AITelemetryMetricCreate(
            metric_name=AIMetricName.TOKENS_TOTAL.value,
            metric_value=float(total_tokens),
            form_id=form_id,
            metadata_json=meta
        ))
        self.repository.save_metric(AITelemetryMetricCreate(
            metric_name=AIMetricName.ESTIMATED_COST.value,
            metric_value=estimated_cost,
            form_id=form_id,
            metadata_json=meta
        ))

    def record_usage(
        self,
        name: AIMetricName,
        value: float = 1.0,
        form_id: Optional[int] = None,
        metadata: Optional[Dict[str, Any]] = None
    ):
        """Increments usage counters (analyses executed, successful plans, rollbacks, etc.)."""
        self.repository.save_metric(AITelemetryMetricCreate(
            metric_name=name.value if hasattr(name, 'value') else str(name),
            metric_value=value,
            form_id=form_id,
            metadata_json=metadata
        ))
