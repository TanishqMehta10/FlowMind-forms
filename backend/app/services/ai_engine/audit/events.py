from enum import Enum

class AIAuditEventType(str, Enum):
    ANALYSIS_STARTED = "analysis_started"
    ANALYSIS_COMPLETED = "analysis_completed"
    RECOMMENDATION_GENERATED = "recommendation_generated"
    PLAN_GENERATED = "plan_generated"
    SAFETY_VALIDATION_STARTED = "safety_validation_started"
    SAFETY_VALIDATION_COMPLETED = "safety_validation_completed"
    EXECUTION_STARTED = "execution_started"
    EXECUTION_COMPLETED = "execution_completed"
    ROLLBACK_TRIGGERED = "rollback_triggered"
    ROLLBACK_COMPLETED = "rollback_completed"
    DRAFT_VERSION_CREATED = "draft_version_created"
    USER_APPLIED_FIX = "user_applied_fix"
    USER_CANCELLED_EXECUTION = "user_cancelled_execution"
    USER_REJECTED_RECOMMENDATION = "user_rejected_recommendation"
