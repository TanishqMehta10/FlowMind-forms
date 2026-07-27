import time
from pydantic import BaseModel
from app.services.ai_engine.providers.base import BaseLLMProvider
from app.services.ai_engine.utils.retry import execute_with_retry
from app.services.ai_engine.utils.logger import log_ai_call

class AIEngineService:
    """
    Unified high-level entrypoint for AI capability executions in FlowMind.
    Enforces dependency injection for providers, tracks latencies, handles formatting
    retries, and processes structured Pydantic response parsing.
    """
    def __init__(self, provider: BaseLLMProvider):
        self.provider = provider

    def run_intelligence_task(
        self,
        prompt: str,
        schema: type[BaseModel] | None = None,
        system_instruction: str | None = None,
        max_retries: int | None = None
    ):
        """
        Executes a prompt through the injected LLM provider.
        Tracks latencies and delegates parsing & retry strategies to utility wrappers.
        """
        provider_name = self.provider.__class__.__name__
        start_time = time.time()
        error_msg = None
        
        try:
            result = execute_with_retry(
                self.provider.call_provider,
                prompt,
                system_instruction=system_instruction,
                schema=schema,
                max_retries=max_retries
            )
            return result
        except Exception as e:
            error_msg = str(e)
            raise
        finally:
            latency = time.time() - start_time
            # Standard telemetry logging
            log_ai_call(
                provider=provider_name,
                latency=latency,
                token_usage={"prompt_tokens": len(prompt) // 4, "completion_tokens": 100} if not error_msg else None,
                errors=error_msg
            )
