from pydantic import BaseModel, Field as PyField
from typing import List, Optional, Any, Dict


class AIFieldOptionSchema(BaseModel):
    label: str
    value: str


class AIFieldSchema(BaseModel):
    label: str
    field_key: str
    field_type: str  # text, number, textarea, select, checkbox, radio, file
    is_required: bool
    placeholder: Optional[str] = None
    default_value: Optional[str] = None
    options: List[AIFieldOptionSchema] = []
    explanation: Optional[str] = None


class AIConditionalRuleSchema(BaseModel):
    source_field_key: str
    operator: str  # equals, not_equals, greater_than, less_than, contains, starts_with, ends_with, is_empty, is_not_empty
    comparison_value: Optional[str] = None
    action_type: str  # show, hide, enable, disable, require, optional
    target_field_key: str


class AIWorkflowStepSchema(BaseModel):
    name: str
    description: Optional[str] = None
    step_type: str  # approval, review, notification
    assigned_to_role: str
    sort_order: int
    explanation: Optional[str] = None


class AIWorkflowSchema(BaseModel):
    name: str
    description: Optional[str] = None
    steps: List[AIWorkflowStepSchema]


class AIBlueprintSchema(BaseModel):
    form_title: str
    form_description: Optional[str] = None
    fields: List[AIFieldSchema]
    rules: List[AIConditionalRuleSchema]
    workflow: Optional[AIWorkflowSchema] = None
    ai_confidence: float = 100.0


class AICopilotGenerateRequest(BaseModel):
    prompt: str
    input_type: str = "text"  # "text" | "voice"
    transcript: Optional[str] = None


class AICopilotCommitRequest(BaseModel):
    blueprint_id: Optional[int] = None
    blueprint: AIBlueprintSchema


class AIScorecardSchema(BaseModel):
    overall: float
    validation: float
    security: float
    accessibility: float
    ux: float
    performance: float
    compliance: float
    business_completeness: float
    workflow_quality: float
    ux_quality: float


class AIRecommendationSchema(BaseModel):
    problem: str
    reason: str
    suggested_fix: str
    expected_improvement: str
    priority: str  # "critical" | "high" | "medium" | "low"
    category: Optional[str] = "technical"  # "technical" | "business" | "workflow" | "best_practices" | "recommendations"
    industry_best_practice: Optional[str] = None
    estimated_score_improvement: Optional[float] = None
    field_to_add: Optional[AIFieldSchema] = None
    action_data: Optional[Dict[str, Any]] = None


class AIAnalysisResponse(BaseModel):
    scores: AIScorecardSchema
    recommendations: List[AIRecommendationSchema]


class AIFormImprovementRequest(BaseModel):
    action: str  # "validation" | "security" | "accessibility" | "time" | "simplify" | "best_practices"
