import pytest
from app.services.ai_engine import (
    settings,
    AIValidationError,
    AIProviderError,
    AIRetryError,
    MockLLMProvider,
    AIEngineService,
    AITestResponse,
    ANALYSIS_PROMPT_TEMPLATE
)

def test_config_loading():
    """Verify AI Engine configurations load correctly with default values."""
    assert settings.provider in ["mock", "gemini", "openai"]
    assert settings.temperature == 0.2
    assert settings.max_tokens == 2048
    assert settings.timeout == 30.0

def test_provider_abstraction():
    """Verify that MockLLMProvider is functional and resolves mock outputs."""
    provider = MockLLMProvider()
    resp = provider.call_provider("hello test")
    assert "success" in resp

def test_prompt_formatting():
    """Verify prompt formatting performs variable substitutions correctly."""
    prompt = ANALYSIS_PROMPT_TEMPLATE.format(form_title="Leave Form", fields_json="[]")
    assert "Leave Form" in prompt
    assert "[]" in prompt

def test_schema_validation_success():
    """Verify correct schema validation parses raw JSON into Pydantic models."""
    provider = MockLLMProvider()
    service = AIEngineService(provider)
    res = service.run_intelligence_task("hello test", schema=AITestResponse)
    assert isinstance(res, AITestResponse)
    assert res.status == "success"
    assert res.result_count == 1

def test_schema_validation_failure():
    """Verify validation errors are caught and raised when parsing malformed JSON."""
    provider = MockLLMProvider()
    # Configure mock provider to always return invalid JSON
    provider.configure_failure_simulation(invalid_json_first_n=5)
    service = AIEngineService(provider)
    
    with pytest.raises(AIRetryError) as exc_info:
        service.run_intelligence_task("hello test", schema=AITestResponse, max_retries=2)
    # Check that the underlying cause was validation error
    assert "All 2 retry attempts failed" in str(exc_info.value)

def test_retry_eventual_success():
    """Verify retry strategy survives early API errors and returns success on later try."""
    provider = MockLLMProvider()
    # Fail first 2 times, succeed on 3rd attempt
    provider.configure_failure_simulation(fail_first_n=2)
    service = AIEngineService(provider)
    
    # Run task with 3 allowed retries.
    # Attempt 1: Fail (API exception)
    # Attempt 2: Fail (API exception)
    # Attempt 3: Succeed
    res = service.run_intelligence_task("hello test", schema=AITestResponse, max_retries=3)
    assert isinstance(res, AITestResponse)
    assert res.status == "success"
    assert provider.call_count == 3
