from enum import Enum

class AIMetricName(str, Enum):
    # Latency Metrics
    LATENCY_ANALYSIS = "latency_analysis"
    LATENCY_SAFETY = "latency_safety"
    LATENCY_EXECUTION = "latency_execution"
    LATENCY_ROLLBACK = "latency_rollback"
    LATENCY_API = "latency_api"
    LATENCY_TOTAL = "latency_total"
    LATENCY_LLM = "latency_llm"
    LATENCY_RULE_ENGINE = "latency_rule_engine"

    # Token Metrics
    TOKENS_PROMPT = "tokens_prompt"
    TOKENS_COMPLETION = "tokens_completion"
    TOKENS_TOTAL = "tokens_total"
    ESTIMATED_COST = "estimated_cost"

    # Usage Counts
    COUNT_ANALYSIS = "count_analysis"
    COUNT_RECOMMENDATIONS = "count_recommendations"
    COUNT_PLANS = "count_plans"
    COUNT_SUCCESS = "count_success"
    COUNT_FAILED = "count_failed"
    COUNT_ROLLBACK = "count_rollback"
    COUNT_ACCEPTED = "count_accepted"
    COUNT_REJECTED = "count_rejected"

    # Health / Errors Counts
    COUNT_ERROR = "count_error"
    COUNT_WARNING = "count_warning"
    COUNT_VALIDATION_FAILURE = "count_validation_failure"
    COUNT_TRANSACTION_FAILURE = "count_transaction_failure"
    COUNT_PROVIDER_FAILURE = "count_provider_failure"
