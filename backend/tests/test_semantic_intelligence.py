import pytest
from app.services.ai_engine import (
    AIEngineService,
    MockLLMProvider,
    SemanticIntelligenceService,
    SemanticIntelligenceReport,
    AIRetryError
)

def test_context_builder():
    """Verify SemanticContextBuilder formats snapshot parameters and statistics."""
    from app.services.ai_engine.semantic.context_builder import SemanticContextBuilder
    builder = SemanticContextBuilder()
    
    form_snapshot = {
        "title": "Expense Claim",
        "description": "Submit business expenses",
        "fields": [
            {"label": "Amount", "field_key": "amount", "field_type": "number", "is_required": True}
        ],
        "rules": [],
        "workflow": None
    }
    
    context = builder.build_context(form_snapshot)
    assert "Expense Claim" in context
    assert "Total Fields: 1" in context
    assert "Required Fields: 1" in context
    assert "Deterministic Rule Violations" in context

def test_prompt_builder():
    """Verify SemanticPromptBuilder formats final prompting payload and handles system prompts."""
    from app.services.ai_engine.semantic.prompt_builder import SemanticPromptBuilder
    builder = SemanticPromptBuilder()
    
    context_str = "Test Form Context"
    prompt = builder.build_prompt(context_str)
    
    assert "Test Form Context" in prompt
    assert "conforming to the SemanticIntelligenceReport" in prompt
    assert "Do NOT check static validation rules" in builder.system_instruction

def test_semantic_service_mock_success():
    """Verify execution flow using the MockLLMProvider and validation matching."""
    provider = MockLLMProvider()
    ai_service = AIEngineService(provider)
    semantic_service = SemanticIntelligenceService(ai_service)
    
    form_snapshot = {
        "title": "Annual Leave Approval",
        "description": "Leave details",
        "fields": [
            {"label": "Employee Name", "field_key": "employee_name", "field_type": "text", "is_required": True}
        ],
        "rules": [],
        "workflow": None
    }
    
    report = semantic_service.analyze_form_semantics(form_snapshot)
    
    assert isinstance(report, SemanticIntelligenceReport)
    assert report.business_category == "Leave Request"
    assert "Emergency Contact" in [f.field_name for f in report.missing_information]
    assert report.confidence == 0.98

def test_semantic_service_validation_failure():
    """Verify that if mock provider returns generic data, it raises validation errors and retry exceptions."""
    provider = MockLLMProvider()
    # Configure mock provider to fail or return invalid JSON on first few calls
    provider.configure_failure_simulation(invalid_json_first_n=3)
    ai_service = AIEngineService(provider)
    semantic_service = SemanticIntelligenceService(ai_service)
    
    form_snapshot = {
        "title": "Annual Leave Approval",
        "fields": []
    }
    
    # max_retries=2 but invalid_json_first_n=3, so it should exhaust retries and raise AIRetryError
    with pytest.raises(AIRetryError):
        semantic_service.analyze_form_semantics(form_snapshot, max_retries=2)
