import time
import pytest
from app.services.ai_engine import DeterministicRuleEngine, RuleResult

def test_valid_form_analysis():
    """Verify that a completely valid form returns zero violations."""
    engine = DeterministicRuleEngine()
    form_snapshot = {
        "fields": [
            {
                "label": "Full Name",
                "field_key": "fullname",
                "field_type": "text",
                "is_required": True,
                "sort_order": 1,
                "placeholder": "Enter full name",
                "explanation": "Required for registration."
            },
            {
                "label": "Remarks",
                "field_key": "remarks",
                "field_type": "textarea",
                "is_required": False,
                "sort_order": 2,
                "placeholder": "Enter remarks",
                "explanation": "Optional remarks text."
            }
        ],
        "rules": [],
        "workflow": {
            "name": "Standard Flow",
            "steps": [
                {
                    "step_order": 1,
                    "name": "Manager Review",
                    "step_type": "approval",
                    "assignee_type": "role",
                    "assigned_to_role": "manager"
                },
                {
                    "step_order": 2,
                    "name": "Email Notification",
                    "step_type": "email"
                }
            ]
        }
    }
    
    start_time = time.time()
    violations = engine.analyze(form_snapshot)
    duration_ms = (time.time() - start_time) * 1000
    
    assert len(violations) == 0
    # Performance assertion: deterministic rules must execute in under 10 milliseconds
    assert duration_ms < 10.0
    print(f"Valid form analysis took {duration_ms:.3f} ms")

def test_invalid_field_violations():
    """Verify detection of empty labels/keys, duplicate keys, and unsupported types."""
    engine = DeterministicRuleEngine()
    form_snapshot = {
        "fields": [
            {
                "label": "",  # Empty Label
                "field_key": "user_name",
                "field_type": "text"
            },
            {
                "label": "First Name",
                "field_key": "",  # Empty Key
                "field_type": "text"
            },
            {
                "label": "Email ID",
                "field_key": "duplicate_key",
                "field_type": "unsupported_xyz"  # Unsupported Type
            },
            {
                "label": "Confirm Email",
                "field_key": "duplicate_key",  # Duplicate Key
                "field_type": "text"
            }
        ],
        "rules": [],
        "workflow": None
    }
    
    violations = engine.analyze(form_snapshot)
    rule_ids = {v.rule_id for v in violations}
    
    assert "RULE_FIELD_EMPTY_LABEL" in rule_ids
    assert "RULE_FIELD_EMPTY_KEY" in rule_ids
    assert "RULE_FIELD_DUPLICATE_KEY" in rule_ids
    assert "RULE_FIELD_UNSUPPORTED_TYPE" in rule_ids
    assert "RULE_WF_MISSING_WORKFLOW" in rule_ids  # Missing workflow triggered because workflow is None

def test_validation_bounds_violations():
    """Verify numeric & date boundaries, and invalid regex detection."""
    engine = DeterministicRuleEngine()
    form_snapshot = {
        "fields": [
            {
                "label": "Regex Field",
                "field_key": "rx_field",
                "field_type": "text",
                "validation_regex": "["  # Invalid regex pattern (missing closing bracket)
            },
            {
                "label": "Weight Input",
                "field_key": "weight",
                "field_type": "number",
                "min_value": 100,
                "max_value": 50  # Min value > Max value
            },
            {
                "label": "Holiday Date",
                "field_key": "holiday",
                "field_type": "date",
                "min_date": "2026-12-31",
                "max_date": "2026-01-01"  # Min date > Max date
            }
        ],
        "rules": [],
        "workflow": None
    }
    
    violations = engine.analyze(form_snapshot)
    rule_ids = {v.rule_id for v in violations}
    
    assert "RULE_VAL_INVALID_REGEX" in rule_ids
    assert "RULE_VAL_NUMERIC_MIN_GT_MAX" in rule_ids
    assert "RULE_VAL_DATE_MIN_GT_MAX" in rule_ids

def test_broken_conditional_logic():
    """Verify detection of broken source or target keys in conditional rules."""
    engine = DeterministicRuleEngine()
    form_snapshot = {
        "fields": [
            {"label": "Title", "field_key": "title", "field_type": "text"}
        ],
        "rules": [
            {
                "source_field_key": "missing_src",  # Broken source key
                "target_field_key": "title",
                "operator": "equals"
            },
            {
                "source_field_key": "title",
                "target_field_key": "missing_tgt",  # Broken target key
                "operator": "equals"
            }
        ],
        "workflow": None
    }
    
    violations = engine.analyze(form_snapshot)
    rule_ids = {v.rule_id for v in violations}
    
    assert "RULE_VAL_CONDITIONAL_BROKEN_SOURCE" in rule_ids
    assert "RULE_VAL_CONDITIONAL_BROKEN_TARGET" in rule_ids

def test_unassigned_workflow_steps():
    """Verify detection of approval steps with no assignees."""
    engine = DeterministicRuleEngine()
    form_snapshot = {
        "fields": [
            {"label": "Name", "field_key": "name", "field_type": "text"}
        ],
        "rules": [],
        "workflow": {
            "name": "Broken Flow",
            "steps": [
                {
                    "step_order": 1,
                    "name": "Audit",
                    "step_type": "approval",
                    "assignee_type": "none"  # Unassigned approval step
                }
            ]
        }
    }
    
    violations = engine.analyze(form_snapshot)
    rule_ids = {v.rule_id for v in violations}
    
    assert "RULE_WF_UNASSIGNED_APPROVAL_STEP" in rule_ids
