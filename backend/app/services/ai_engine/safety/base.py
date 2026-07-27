from abc import ABC, abstractmethod
from pydantic import BaseModel, Field

class SafetyValidationResult(BaseModel):
    """
    Single validation check outcome representation.
    """
    validator: str = Field(..., description="Name of the safety validator class")
    status: str = Field(..., description="Status: PASSED, FAILED, WARNING")
    message: str = Field(..., description="Details of the safety check")
    severity: str = Field(..., description="Severity of infraction: CRITICAL, HIGH, MEDIUM, LOW")
    recommendation: str | None = Field(default=None, description="Suggested resolution steps")

class SafetyValidationReport(BaseModel):
    """
    Consolidated report summarizing overall safety, risks, and manual approval requirements.
    """
    overall_status: str = Field(..., description="PASSED, FAILED, WARNINGS")
    risk_level: str = Field(..., description="Dynamic risk score: CRITICAL, HIGH, MEDIUM, LOW")
    human_approval_required: bool = Field(..., description="True if manual administrator sign-off is needed")
    validation_results: list[SafetyValidationResult] = Field(default_factory=list)

class BaseSafetyValidator(ABC):
    """
    Abstract Base Class for all security and compliance safety validators.
    """
    @abstractmethod
    def validate(
        self,
        execution_plan: dict,
        form_snapshot: dict,
        workflow_snapshot: dict | None,
        user_context: dict,
        org_context: dict | None = None
    ) -> list[SafetyValidationResult]:
        """
        Evaluates execution plan parameters against safety constraints.
        Must execute without network or database dependencies.
        """
        pass
