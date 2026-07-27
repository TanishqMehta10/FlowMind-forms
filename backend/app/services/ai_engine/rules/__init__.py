from app.services.ai_engine.rules.base import RuleResult, BaseRule
from app.services.ai_engine.rules.registry import registry, register_rule
from app.services.ai_engine.rules.engine import DeterministicRuleEngine

# Import all plugins to execute their self-registration decorators upon package load
from app.services.ai_engine.rules import (
    field_rules,
    validation_rules,
    ux_rules,
    accessibility_rules,
    security_rules,
    workflow_rules,
    business_rules
)
