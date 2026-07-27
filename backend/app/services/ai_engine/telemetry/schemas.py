from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from typing import Optional, Dict, Any, List

class AITelemetryMetricCreate(BaseModel):
    metric_name: str
    metric_value: float
    form_id: Optional[int] = None
    metadata_json: Optional[Dict[str, Any]] = None

class AITelemetryMetricResponse(BaseModel):
    id: int
    timestamp: datetime
    metric_name: str
    metric_value: float
    form_id: Optional[int]
    metadata_json: Optional[Dict[str, Any]]

    model_config = ConfigDict(from_attributes=True)

class HealthSummaryResponse(BaseModel):
    status: str  # "healthy" | "degraded" | "unhealthy"
    error_count: int
    warning_count: int
    validation_failures: int
    transaction_failures: int
    ai_provider_failures: int
    uptime_percentage: float

class AIUsageStatisticsResponse(BaseModel):
    total_analyses: int
    total_recommendations: int
    total_plans_executed: int
    successful_executions: int
    failed_executions: int
    total_rollbacks: int
    user_accepted_fixes: int
    user_rejected_fixes: int

class ExecutionStatisticsResponse(BaseModel):
    avg_analysis_duration_ms: float
    avg_safety_validation_duration_ms: float
    avg_execution_duration_ms: float
    avg_rollback_duration_ms: float
    avg_api_latency_ms: float
    avg_total_latency_ms: float
    avg_llm_response_latency_ms: float
    avg_rule_engine_latency_ms: float
    total_tokens_used: int
    total_estimated_cost_usd: float
