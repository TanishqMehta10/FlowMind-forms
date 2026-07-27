from abc import ABC, abstractmethod
from pydantic import BaseModel, Field

class RuleResult(BaseModel):
    """
    Pydantic schema representing a deterministic rule violation result.
    """
    rule_id: str = Field(..., description="Unique code identifying the rule")
    category: str = Field(..., description="Category of rule violation (field, validation, ux, accessibility, security, workflow, business)")
    severity: str = Field(..., description="Severity level: CRITICAL, HIGH, MEDIUM, LOW")
    problem: str = Field(..., description="Short description of the violation")
    explanation: str = Field(..., description="Details explaining why the violation is an issue")
    suggested_fix: str = Field(..., description="Instruction on how to resolve the issue")
    auto_fixable: bool = Field(..., description="Whether an automated code patch can fix it")
    confidence: float = Field(1.0, description="Confidence of the evaluation (1.0 for deterministic rules)")
    source: str = Field(..., description="Name of the rule class evaluating the form")

class BaseRule(ABC):
    """
    Abstract Base Class for all rule plugins.
    """
    @abstractmethod
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        """
        Evaluates the form snapshot and returns list of rule violations.
        Must execute without network or database dependencies.
        """
        pass
