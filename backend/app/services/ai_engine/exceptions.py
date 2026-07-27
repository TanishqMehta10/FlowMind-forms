class AIError(Exception):
    """Base exception for all AI Engine errors."""
    pass

class AIProviderError(AIError):
    """Raised when an LLM provider endpoint fails (e.g. HTTP status != 200, timeout)."""
    pass

class AIValidationError(AIError):
    """Raised when LLM response JSON is invalid or fails schema validation."""
    pass

class AIRetryError(AIError):
    """Raised when retry attempts are completely exhausted."""
    pass
