import pytest
from app.services.ai_engine import (
    FixPlanningEngine,
    FusedRecommendation,
    FixPlan
)

def test_fix_planning_and_dependencies():
    """Verify plan steps translation, dependencies resolution, rollback sequencing, and state previews."""
    planner = FixPlanningEngine()

    form_snapshot = {
        "title": "Expense Claim",
        "description": "Claim details",
        "fields": [
            {"label": "Expense ID", "field_key": "expense_id", "field_type": "text", "is_required": False}
        ],
        "workflow": {
            "name": "Standard Flow",
            "steps": []
        }
    }

    # Recommendations:
    # 1. Missing "Receipt Attachment" field
    # 2. Missing "Audit receipt" workflow step (which depends on Receipt Attachment field)
    recs = [
        FusedRecommendation(
            id="rec_missing_receipt",
            category="Business",
            priority="HIGH",
            problem="Missing recommended business field: 'Receipt Attachment'",
            explanation="Receipt is required to verify expense authenticity.",
            suggested_fix="Add a new file field titled 'Receipt Attachment'.",
            auto_fixable=True,
            confidence_score=0.98,
            source="SemanticEngine",
            difficulty="EASY",
            risk_level="HIGH",
            human_approval_required=False
        ),
        FusedRecommendation(
            id="rec_workflow_hr_audit",
            category="Workflow",
            priority="HIGH",
            problem="Recommended approval step: 'HR Audit'",
            explanation="Audit receipt attachment files.",
            suggested_fix="Add a workflow step titled 'HR Audit' assigned to hr role.",
            auto_fixable=True,
            confidence_score=0.95,
            source="SemanticEngine",
            difficulty="MEDIUM",
            risk_level="MEDIUM",
            human_approval_required=True
        )
    ]

    plan = planner.generate_execution_plan(form_snapshot, recs)

    assert isinstance(plan, FixPlan)
    assert len(plan.steps) == 2
    assert len(plan.rollback_steps) == 2

    # Verification of dependency ordering (add_field must precede update_workflow)
    step_actions = [s.action for s in plan.steps]
    assert step_actions == ["add_field", "update_workflow"]

    # Verification of rollback sequencing (exact reverse order: update_workflow rollback precedes add_field rollback)
    rollback_actions = [r.action for r in plan.rollback_steps]
    assert rollback_actions == ["update_workflow", "delete_field"]

    # Verify Preview Generation
    # Before state should have 1 field
    assert len(plan.preview.before_state.get("fields", [])) == 1
    # After state should have 2 fields (Expense ID + Receipt Attachment)
    assert len(plan.preview.after_state.get("fields", [])) == 2
    
    # Check that receipt_attachment field is present in after_state
    field_keys = {f["field_key"] for f in plan.preview.after_state["fields"]}
    assert "receipt_attachment" in field_keys
    
    # Check that complexity and risk are updated
    assert plan.complexity == "MEDIUM"
    assert plan.execution_risk == "HIGH"
