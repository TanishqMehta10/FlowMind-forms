import time
import json
from pydantic import BaseModel, ValidationError
from app.services.ai_engine.config import settings
from app.services.ai_engine.exceptions import AIProviderError, AIValidationError, AIRetryError

def execute_with_retry(
    callable_func,
    *args,
    schema: type[BaseModel] | None = None,
    max_retries: int | None = None,
    **kwargs
):
    """
    Orchestrates execution of an LLM provider call with automatic retry logic.
    Retries on network/provider exceptions (AIProviderError) and format validation issues (AIValidationError).
    Implements exponential backoff to prevent API hammering.
    """
    retries = max_retries if max_retries is not None else settings.retry_count
    last_exception = None
    
    for attempt in range(1, retries + 1):
        try:
            # 1. Call the provider
            raw_response = callable_func(*args, **kwargs)
            
            # 2. Schema check (if provided)
            if schema is not None:
                try:
                    parsed_json = json.loads(raw_response)
                except json.JSONDecodeError as jde:
                    raise AIValidationError(f"Invalid JSON returned: {jde}") from jde
                
                try:
                    validated_model = schema(**parsed_json)
                    return validated_model
                except ValidationError as ve:
                    raise AIValidationError(f"Pydantic validation failed: {ve}") from ve
            
            return raw_response
            
        except (AIProviderError, AIValidationError) as e:
            last_exception = e
            
            # Log the retry details
            from app.services.ai_engine.utils.logger import log_ai_retry
            log_ai_retry(attempt, retries, str(e))
            
            if attempt < retries:
                # Exponential backoff sleep (0.5s, 1s, 2s)
                time.sleep(0.5 * (2 ** (attempt - 1)))
                
    raise AIRetryError(
        f"All {retries} retry attempts failed. Last exception: {str(last_exception)}"
    ) from last_exception
