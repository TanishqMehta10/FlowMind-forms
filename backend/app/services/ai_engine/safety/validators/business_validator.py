from app.services.ai_engine.safety.base import BaseSafetyValidator, SafetyValidationResult
from app.services.ai_engine.safety.registry import register_safety_validator

@register_safety_validator
class BusinessValidator(BaseSafetyValidator):
    """
    Ensures that AI execution plans do not delete critical business identifiers,
    break core validation rules, or dissolve required workflow approval chains.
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
        
        # 1. Critical fields preservation check
        # Define fields considered critical to any standard form process
        critical_keywords = {"id", "amount", "price", "total", "email", "tax_id", "salary", "cost"}
        
        for step in execution_plan.get("steps", []):
            action = step.get("action")
            target = step.get("target")
            payload = step.get("payload", {})
            
            if target == "fields" and action == "delete_field":
                deleted_key = payload.get("field_key", "").lower()
                
                # Check if deleted key is critical
                is_critical = any(kw in deleted_key for kw in critical_keywords)
                if is_critical:
                    results.append(SafetyValidationResult(
                        validator=self.__class__.__name__,
                        status="FAILED",
                        message=f"Business Policy Error: Deletion of critical identifier field '{deleted_key}' is blocked.",
                        severity="CRITICAL",
                        recommendation="Retain critical identifier fields to prevent database reporting failures."
                    ))

        # 2. Critical workflow steps preservation check
        for step in execution_plan.get("steps", []):
            action = step.get("action")
            target = step.get("target")
            payload = step.get("payload", {})
            
            if target == "workflow" and action == "update_workflow":
                # Check if a step removal action is requested
                # e.g., "remove_step" in payload or empty steps list
                remove_target = payload.get("remove_step", "")
                if remove_target:
                    # Look up the step details in the original workflow snapshot to check its type
                    steps = (workflow_snapshot or {}).get("steps", [])
                    for s in steps:
                        if s.get("name") == remove_target and s.get("step_type", "").lower() == "approval":
                            results.append(SafetyValidationResult(
                                validator=self.__class__.__name__,
                                status="FAILED",
                                message=f"Business Policy Error: Deletion of required approval step '{remove_target}' is blocked.",
                                severity="HIGH",
                                recommendation="Retain approval steps to preserve audit trails."
                            ))
                            
                elif "steps" in payload and not payload.get("steps"):
                    results.append(SafetyValidationResult(
                        validator=self.__class__.__name__,
                        status="FAILED",
                        message="Business Policy Error: Resetting the entire workflow step configuration is blocked.",
                        severity="CRITICAL",
                        recommendation="Keep a minimum of one approval or review step in active workflows."
                    ))
                    
        return results
