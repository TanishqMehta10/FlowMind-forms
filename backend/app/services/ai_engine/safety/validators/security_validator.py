import re
from app.services.ai_engine.safety.base import BaseSafetyValidator, SafetyValidationResult
from app.services.ai_engine.safety.registry import register_safety_validator

@register_safety_validator
class SecurityValidator(BaseSafetyValidator):
    """
    Prevents script injection attacks, XSS tags, unsafe HTML entities,
    and plain text passwords from being inserted into form schemas.
    """
    def __init__(self):
        # Match HTML tags or javascript execution tokens
        self.injection_pattern = re.compile(
            r"(<script|javascript:|onload=|onerror=|<iframe|<object|<embed|alert\(|document\.cookie)",
            re.IGNORECASE
        )

    def _scan_for_injection(self, value) -> bool:
        """Recursively scans payloads for script or HTML injection strings."""
        if isinstance(value, str):
            if self.injection_pattern.search(value):
                return True
        elif isinstance(value, dict):
            for k, val in value.items():
                if self._scan_for_injection(val):
                    return True
        elif isinstance(value, list):
            for item in value:
                if self._scan_for_injection(item):
                    return True
        return False

    def validate(
        self,
        execution_plan: dict,
        form_snapshot: dict,
        workflow_snapshot: dict | None,
        user_context: dict,
        org_context: dict | None = None
    ) -> list[SafetyValidationResult]:
        results = []
        
        # 1. Scan the entire execution plan for script/HTML injection
        if self._scan_for_injection(execution_plan):
            results.append(SafetyValidationResult(
                validator=self.__class__.__name__,
                status="FAILED",
                message="Security Violation: Malicious script or HTML injection detected in execution payload.",
                severity="CRITICAL",
                recommendation="Sanitize all text parameters and remove scripts or unsafe tags."
            ))

        # 2. Check for plain text password field creation
        for step in execution_plan.get("steps", []):
            action = step.get("action")
            target = step.get("target")
            payload = step.get("payload", {})
            
            if target == "fields" and action in {"add_field", "update_field"}:
                label = payload.get("label", "").lower()
                key = payload.get("field_key", "").lower()
                ftype = payload.get("field_type", "").lower()
                
                if "password" in label or "password" in key:
                    if ftype == "text":
                        results.append(SafetyValidationResult(
                            validator=self.__class__.__name__,
                            status="FAILED",
                            message="Security Violation: Plain text password field collection is blocked.",
                            severity="CRITICAL",
                            recommendation="Configure password inputs to use masked values."
                        ))

        return results
