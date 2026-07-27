from pydantic import BaseModel, Field

class AIRecommendation(BaseModel):
    """
    Pydantic schema representing a single semantic suggestion.
    """
    id: str = Field(..., description="Unique recommendation ID")
    category: str = Field(..., description="Category of the recommendation (ux, security, compliance, etc.)")
    priority: str = Field(..., description="Priority scale (CRITICAL, HIGH, MEDIUM, LOW)")
    problem: str = Field(..., description="Summary statement of the problem")
    reason: str = Field(..., description="Semantic reason explaining the risk/UX issue")
    confidence_score: float = Field(..., ge=0.0, le=1.0, description="Confidence of recommendations")

class AIIntelligenceReport(BaseModel):
    """
    Pydantic model representing the overall intelligence run report.
    """
    overall_score: float = Field(..., ge=0.0, le=100.0)
    scores: dict = Field(..., description="UX, compliance, validation, and security breakdowns")
    recommendations: list[AIRecommendation] = Field(default_factory=list)


# Simple generic schema to test Pydantic validation on arbitrary test responses
class AITestResponse(BaseModel):
    """Generic Pydantic schema for testing structured output parsing and retries."""
    status: str
    result_count: int
    message: str


# ==========================================
# Expanded Phase 3 Semantic Intelligence Schemas
# ==========================================

class MissingFieldRecommendation(BaseModel):
    """Field recommendation for business completeness."""
    field_name: str = Field(..., description="Name of the recommended field")
    field_type: str = Field(..., description="Suggested type: text, number, select, date, file, etc.")
    reason: str = Field(..., description="Explanation of why this field is operationally necessary")
    is_required: bool = Field(default=False)

class SemanticWorkflowRecommendation(BaseModel):
    """Workflow approval routing recommendation."""
    step_name: str = Field(..., description="Name of the approval step (e.g. Finance Audit)")
    step_type: str = Field(..., description="Type of step (approval, review, email, webhook)")
    assigned_role: str = Field(..., description="Target role assignee (e.g. finance, manager, hr)")
    reason: str = Field(..., description="Reason explaining the business requirement for this step")

class AutomationRecommendation(BaseModel):
    """Integration/notification automation suggestion."""
    automation_type: str = Field(..., description="Email, Webhook, ERP, CRM, Slack, Teams, etc.")
    target_system: str = Field(..., description="System to integrate (e.g. Salesforce, Slack)")
    reason: str = Field(..., description="Reason explaining the automation value")

class ComplianceFinding(BaseModel):
    """Security or privacy policy compliance detection."""
    standard: str = Field(..., description="Standard or law violated: GDPR, HIPAA, PII, Financial")
    details: str = Field(..., description="Details of the sensitive data or exposure found")
    risk_level: str = Field(..., description="Risk scale: CRITICAL, HIGH, MEDIUM, LOW")

class RiskFinding(BaseModel):
    """Business, operational, compliance, or security risk finding."""
    category: str = Field(..., description="Risk category (security, operational, compliance, business)")
    description: str = Field(..., description="Summary of the potential risk exposure")
    impact: str = Field(..., description="Business impact description if the risk is triggered")

class SemanticIntelligenceReport(BaseModel):
    """
    Exhaustive response model for the Semantic Intelligence LLM engine.
    Collects business purpose, completeness recommendations, compliance, automation, and risk results.
    """
    business_purpose: str = Field(..., description="Inferred detailed business purpose of the form")
    business_category: str = Field(..., description="Inferred category name (e.g. Leave Request, Expense Claim)")
    typical_business_process: str = Field(..., description="Description of the typical process triggered by this form")
    
    missing_information: list[MissingFieldRecommendation] = Field(
        default_factory=list, description="Missing fields needed for operational completeness"
    )
    workflow_recommendations: list[SemanticWorkflowRecommendation] = Field(
        default_factory=list, description="Optimal approval flow steps recommendations"
    )
    automation_recommendations: list[AutomationRecommendation] = Field(
        default_factory=list, description="Integration and notification automation triggers"
    )
    compliance_findings: list[ComplianceFinding] = Field(
        default_factory=list, description="GDPR, HIPAA, PII or audit exposures found"
    )
    risk_findings: list[RiskFinding] = Field(
        default_factory=list, description="Operational, security, compliance or financial business risks"
    )
    
    reasoning: str = Field(..., description="Detailed explanation of the semantic analysis reasoning")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Overall LLM engine confidence score")


# ==========================================
# Phase 4 Recommendation Fusion Schemas
# ==========================================

class FusedRecommendation(BaseModel):
    """
    Aggregated and deduplicated recommendation combining static rules and LLM semantics.
    """
    id: str = Field(..., description="Stable, hash-based recommendation identifier")
    category: str = Field(..., description="Category: Security, Compliance, Workflow, UX, Accessibility, Automation, Business")
    priority: str = Field(..., description="Dynamic priority: CRITICAL, HIGH, MEDIUM, LOW")
    problem: str = Field(..., description="Brief problem summary")
    explanation: str = Field(..., description="Explains why this is an issue (the 'why')")
    suggested_fix: str = Field(..., description="Explains the recommended action to resolve the issue")
    auto_fixable: bool = Field(..., description="True if the platform can auto-apply this fix")
    confidence_score: float = Field(..., ge=0.0, le=1.0, description="Weight indicating analysis confidence")
    source: str = Field(..., description="Source of verification: RuleEngine, SemanticEngine, or Fused")
    
    # Metadata attributes
    difficulty: str = Field(..., description="Estimated effort to fix: EASY, MEDIUM, HARD")
    risk_level: str = Field(..., description="Associated platform/operational risk level: CRITICAL, HIGH, MEDIUM, LOW")
    human_approval_required: bool = Field(..., description="Flags if a human administrator must approve the patch")

class ReadinessScores(BaseModel):
    """
    Readiness breakdown percentages from 0 to 100.
    """
    business: float = Field(..., ge=0.0, le=100.0)
    workflow: float = Field(..., ge=0.0, le=100.0)
    security: float = Field(..., ge=0.0, le=100.0)
    compliance: float = Field(..., ge=0.0, le=100.0)
    ux: float = Field(..., ge=0.0, le=100.0)
    automation: float = Field(..., ge=0.0, le=100.0)
    overall: float = Field(..., ge=0.0, le=100.0)

class FusedIntelligenceReport(BaseModel):
    """
    Unified production intelligence report containing inferred categories, readiness metrics,
    and structured deduplicated recommendations.
    """
    business_purpose: str = Field(..., description="Detailed purpose of the business form")
    business_category: str = Field(..., description="Form category classification name")
    typical_business_process: str = Field(..., description="Description of the business pipeline")
    readiness_scores: ReadinessScores = Field(..., description="Category readiness scores")
    recommendations: list[FusedRecommendation] = Field(default_factory=list, description="Consolidated recommendations")


# ==========================================
# Phase 5 AI Fix Planning Schemas
# ==========================================

class ExecutionStep(BaseModel):
    """
    Single step inside a sequential execution plan.
    """
    step_id: str = Field(..., description="Unique step identifier")
    action: str = Field(..., description="Action type: add_field, update_field, delete_field, add_rule, update_workflow")
    target: str = Field(..., description="Component target: fields, rules, or workflow")
    payload: dict = Field(default_factory=dict, description="Action payload parameters")
    depends_on: list[str] = Field(default_factory=list, description="List of step_ids this step depends upon")

class RollbackStep(BaseModel):
    """
    Single rollback action to revert an execution step.
    """
    step_id: str = Field(..., description="Unique rollback step identifier")
    action: str = Field(..., description="Reversion action type")
    target: str = Field(..., description="Component target")
    payload: dict = Field(default_factory=dict, description="Rollback payload parameters")

class StatePreview(BaseModel):
    """
    State snapshot representation showing the 'before' and 'after' state.
    """
    before_state: dict = Field(..., description="Snapshot structure before applying the execution plan")
    after_state: dict = Field(..., description="Calculated simulated snapshot structure after applying the plan")

class FixPlan(BaseModel):
    """
    Consolidated plan containing sequentially ordered steps, rollbacks, and simulated previews.
    """
    plan_id: str = Field(..., description="Stable execution plan identifier")
    recommendation_ids: list[str] = Field(..., description="List of recommendation IDs addressed by this plan")
    complexity: str = Field(..., description="Plan complexity: EASY, MEDIUM, HARD")
    execution_risk: str = Field(..., description="Plan risk: SAFE, MEDIUM, HIGH")
    reversible: bool = Field(default=True, description="True if a complete rollback plan is provided")
    steps: list[ExecutionStep] = Field(..., description="Topologically ordered execution steps")
    rollback_steps: list[RollbackStep] = Field(..., description="Reverse order rollback actions")
    preview: StatePreview = Field(..., description="Simulated state transition preview")
