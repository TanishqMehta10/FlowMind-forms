from datetime import datetime
from pydantic import BaseModel, ConfigDict
from app.constants.rule_constants import RuleOperator, RuleAction


class ConditionalRuleCreate(BaseModel):
    """
    Pydantic schema for creating a new conditional rule.
    """
    source_field_id: int
    target_field_id: int
    operator: RuleOperator
    comparison_value: str | None = None
    action_type: RuleAction
    execution_order: int = 1
    is_active: bool = True


class ConditionalRuleUpdate(BaseModel):
    """
    Pydantic schema for updating an existing conditional rule.
    """
    source_field_id: int | None = None
    target_field_id: int | None = None
    operator: RuleOperator | None = None
    comparison_value: str | None = None
    action_type: RuleAction | None = None
    execution_order: int | None = None
    is_active: bool | None = None


class ConditionalRuleResponse(BaseModel):
    """
    Pydantic schema representing a conditional rule response payload.
    """
    id: int
    form_version_id: int
    source_field_id: int
    target_field_id: int
    operator: RuleOperator
    comparison_value: str | None
    action_type: RuleAction
    execution_order: int
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
