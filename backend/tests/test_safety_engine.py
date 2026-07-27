import pytest
from app.services.ai_engine import (
    SafetyValidationEngine,
    SafetyValidationReport
)

def test_permission_failures():
    """Verify that user permission missing triggers failed validation result."""
    engine = SafetyValidationEngine()
    
    plan = {"steps": []}
    form = {"fields": []}
    
    # Missing edit/ai rights
    user_ctx = {
        "can_edit_forms": False,
        "can_edit_workflows": False,
        "has_ai_execution_permission": False,
        "is_owner": False,
        "role": "viewer"
    }
    
    report = engine.validate_plan(plan, form, None, user_ctx)
    
    assert report.overall_status == "FAILED"
    assert report.risk_level == "CRITICAL"
    assert any("edit form" in r.message.lower() for r in report.validation_results)
    assert any("execution permission" in r.message.lower() for r in report.validation_results)

def test_duplicate_keys_validation():
    """Verify that adding fields with duplicate keys is blocked."""
    engine = SafetyValidationEngine()
    
    plan = {
        "steps": [
            {
                "step_id": "step_1",
                "action": "add_field",
                "target": "fields",
                "payload": {"field_key": "duplicate_key", "label": "Label 1"}
            },
            {
                "step_id": "step_2",
                "action": "add_field",
                "target": "fields",
                "payload": {"field_key": "duplicate_key", "label": "Label 2"}
            }
        ]
    }
    
    form = {"fields": []}
    
    # Valid user permissions
    user_ctx = {
        "can_edit_forms": True,
        "can_edit_workflows": True,
        "has_ai_execution_permission": True,
        "is_owner": True,
        "role": "admin"
    }
    
    report = engine.validate_plan(plan, form, None, user_ctx)
    
    assert report.overall_status == "FAILED"
    assert any("Duplicate field key" in r.message for r in report.validation_results)

def test_security_injections():
    """Verify that plain text passwords and script injections are blocked."""
    engine = SafetyValidationEngine()
    
    # Executable script in field label
    plan = {
        "steps": [
            {
                "step_id": "step_1",
                "action": "add_field",
                "target": "fields",
                "payload": {
                    "field_key": "safe_key",
                    "label": "Inject <script>alert(1)</script>"
                }
            }
        ]
    }
    
    form = {"fields": []}
    
    user_ctx = {
        "can_edit_forms": True,
        "can_edit_workflows": True,
        "has_ai_execution_permission": True,
        "is_owner": True,
        "role": "admin"
    }
    
    report = engine.validate_plan(plan, form, None, user_ctx)
    
    assert report.overall_status == "FAILED"
    assert report.risk_level == "CRITICAL"
    assert any("script or HTML injection" in r.message for r in report.validation_results)

def test_dry_run_unsupported_actions():
    """Verify that unsupported step actions/targets are caught in dry-run checks."""
    engine = SafetyValidationEngine()
    
    plan = {
        "steps": [
            {
                "step_id": "step_1",
                "action": "unsupported_action_xyz",
                "target": "fields",
                "payload": {"field_key": "key"}
            }
        ]
    }
    
    form = {"fields": []}
    user_ctx = {
        "can_edit_forms": True,
        "can_edit_workflows": True,
        "has_ai_execution_permission": True,
        "is_owner": True,
        "role": "admin"
    }
    
    report = engine.validate_plan(plan, form, None, user_ctx)
    assert report.overall_status == "FAILED"
    assert any("unsupported action" in r.message for r in report.validation_results)
