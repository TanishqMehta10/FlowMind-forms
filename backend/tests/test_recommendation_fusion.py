import pytest
from app.services.ai_engine import (
    DeterministicRuleEngine,
    SemanticIntelligenceReport,
    RecommendationFusionEngine,
    RuleResult,
    MissingFieldRecommendation,
    SemanticWorkflowRecommendation,
    ComplianceFinding,
    AutomationRecommendation,
    RiskFinding,
    FusedIntelligenceReport
)

def test_recommendation_fusion():
    """Verify merging, deduplication, prioritization, scoring, and metadata configurations."""
    fusion_engine = RecommendationFusionEngine()

    # Create dummy rule violations
    rule_violations = [
        RuleResult(
            rule_id="RULE_WF_UNASSIGNED_APPROVAL_STEP",
            category="workflow",
            severity="CRITICAL",
            problem="Approval step lacks an assignee: 'Manager Audit'",
            explanation="Requires an assignee to receive task items.",
            suggested_fix="Define role or user.",
            auto_fixable=False,
            source="UnassignedApprovalStepRule"
        ),
        RuleResult(
            rule_id="RULE_SEC_MISSING_PRIVACY_CONSENT",
            category="security",
            severity="HIGH",
            problem="PII data collection missing Privacy Consent checkbox",
            explanation="Privacy policy agreement checkbox required.",
            suggested_fix="Add required consent field.",
            auto_fixable=True,
            source="MissingConsentCheckboxRule"
        )
    ]

    # Create dummy semantic intelligence report
    semantic_report = SemanticIntelligenceReport(
        business_purpose="Track expense items submitted by users.",
        business_category="Expense Claim",
        typical_business_process="Submit -> Manager Audits -> Payout",
        missing_information=[
            MissingFieldRecommendation(
                field_name="Receipt Attachment",
                field_type="file",
                reason="Needed for tax auditing purposes.",
                is_required=True
            )
        ],
        workflow_recommendations=[
            # This should trigger deduplication because 'manager' is in the approval step title or role
            SemanticWorkflowRecommendation(
                step_name="Manager Audit",
                step_type="approval",
                assigned_role="manager",
                reason="Manager validates that expense matches project budget."
            )
        ],
        automation_recommendations=[
            AutomationRecommendation(
                automation_type="Webhook",
                target_system="Slack Channel",
                reason="Send real-time alerts to the team."
            )
        ],
        compliance_findings=[
            # This should trigger deduplication with the privacy consent rule violation
            ComplianceFinding(
                standard="GDPR",
                details="Form stores claimant identification without explicit consent checkboxes.",
                risk_level="HIGH"
            )
        ],
        risk_findings=[
            RiskFinding(
                category="operational",
                description="Double reimbursement claims could occur.",
                impact="Financial losses."
            )
        ],
        reasoning="Simple expense form missing attachments and alert webhooks.",
        confidence=0.95
    )

    fused_report = fusion_engine.fuse(rule_violations, semantic_report)

    assert isinstance(fused_report, FusedIntelligenceReport)
    assert fused_report.business_category == "Expense Claim"
    assert len(fused_report.recommendations) > 0

    # Retrieve specific categories
    categories = {r.category for r in fused_report.recommendations}
    assert "Workflow" in categories
    assert "Security" in categories or "Compliance" in categories
    assert "Automation" in categories
    assert "Business" in categories

    # Verify deduplication triggered on 'Manager Audit' workflow recommendation
    workflow_recs = [r for r in fused_report.recommendations if r.category == "Workflow"]
    # We should have exactly one fused workflow recommendation
    assert len(workflow_recs) == 1
    assert workflow_recs[0].source == "Fused"
    assert "Manager Audit" in workflow_recs[0].problem
    assert "Manager validates" in workflow_recs[0].explanation

    # Verify readiness scores
    assert 0.0 <= fused_report.readiness_scores.overall <= 100.0
    assert fused_report.readiness_scores.workflow < 100.0 # because there was a critical violation

    # Verify metadata fields on Fused Recommendations
    for rec in fused_report.recommendations:
        assert rec.difficulty in {"EASY", "MEDIUM", "HARD"}
        assert rec.risk_level in {"CRITICAL", "HIGH", "MEDIUM", "LOW"}
        assert isinstance(rec.human_approval_required, bool)
