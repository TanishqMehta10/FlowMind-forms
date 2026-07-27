from app.services.ai_engine.exceptions import AIError

class ExecutionError(AIError):
    """Base exception for all Execution Engine errors."""
    pass

class TransactionError(ExecutionError):
    """Raised when transaction management fails (e.g., locking conflicts, nesting)."""
    pass

class ValidationError(ExecutionError):
    """Raised when post-execution validations fail."""
    pass
