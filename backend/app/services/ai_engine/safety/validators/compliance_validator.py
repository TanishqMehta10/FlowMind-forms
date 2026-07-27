import copy
from app.services.ai_engine.safety.base import BaseSafetyValidator, SafetyValidationResult
from app.services.ai_engine.safety.registry import register_safety_validator

@register_safety_validator
class ComplianceValidator(BaseSafetyValidator):
    """
    Verifies that the simulated form after-state respects GDPR, PII protections,
    and requires consent agreements when storing sensitive personal parameters.
    """
    def validate(
        self,
        execution_plan: dict,
        form_snapshot: dict,
        workflow_snapshot: dict | None,
        user_context: dict,
        org_context: dict | None = None
    ) -> list[SafetyValidationResult]:
        results = []
        
        # 1. Clone state and apply execution plan
        simulated_state = copy.deepcopy(form_snapshot)
        fields = simulated_state.setdefault("fields", [])
        
        for step in execution_plan.get("steps", []):
            action = step.get("action")
            target = step.get("target")
            payload = step.get("payload", {})
            
            if target == "fields":
                if action == "add_field":
                    fields.append(payload)
                elif action == "update_field":
                    key = payload.get("field_key")
                    for f in fields:
                        if f.get("field_key") == key:
                            f.update(payload)
                elif action == "delete_field":
                    key = payload.get("field_key")
                    simulated_state["fields"] = [f for f in fields if f.get("field_key") != key]
                    fields = simulated_state["fields"]

        # 2. Check for PII presence
        pii_keywords = {"email", "phone", "address", "ssn", "passport", "medical", "birth", "signature"}
        has_pii = False
        
        for f in fields:
            label = f.get("label", "").lower()
            key = f.get("field_key", "").lower()
            if any(kw in label or kw in key for kw in pii_keywords):
                has_pii = True
                break

        # 3. GDPR Check: If PII is collected, require a consent/privacy checkbox field
        if has_pii:
            has_consent = False
            for f in fields:
                field_key = f.get("field_key", "").lower()
                field_type = f.get("field_type", "").lower()
                # Check for consent keyword and checkbox type
                if ("consent" in field_key or "agree" in field_key or "privacy" in field_key) and field_type == "checkbox":
                    has_consent = True
                    break
            
            if not has_consent:
                results.append(SafetyValidationResult(
                    validator=self.__class__.__name__,
                    status="FAILED",
                    message="Compliance Violation: Form collects personally identifiable information (PII) but lacks a required Privacy Consent checkbox.",
                    severity="HIGH",
                    recommendation="Add a required checkbox field mapping to user agreement/privacy policy acceptance."
                ))

        return results
