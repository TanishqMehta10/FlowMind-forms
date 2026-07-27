from app.services.ai_engine.safety.base import BaseSafetyValidator, SafetyValidationResult
from app.services.ai_engine.safety.registry import register_safety_validator

@register_safety_validator
class ExecutionValidator(BaseSafetyValidator):
    """
    Performs dry-run checks on the execution steps to verify that every action
    is valid, target structures exist, and depends_on step keys exist in the plan.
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
        steps = execution_plan.get("steps", [])
        
        # 1. Map existing field keys in original snapshot
        original_keys = {f.get("field_key") for f in form_snapshot.get("fields", []) if f.get("field_key")}
        
        # Keep track of keys added during the plan steps to verify sequential additions
        planned_added_keys = set()
        
        # 2. Gather step IDs present in the plan to verify dependencies
        plan_step_ids = {s.get("step_id") for s in steps if s.get("step_id")}

        supported_actions = {"add_field", "update_field", "delete_field", "add_rule", "update_workflow"}
        supported_targets = {"fields", "rules", "workflow"}

        for idx, s in enumerate(steps):
            action = s.get("action")
            target = s.get("target")
            payload = s.get("payload", {})
            step_id = s.get("step_id", f"index_{idx}")
            depends = s.get("depends_on", [])

            # A. Check action and target validity
            if action not in supported_actions:
                results.append(SafetyValidationResult(
                    validator=self.__class__.__name__,
                    status="FAILED",
                    message=f"Dry-Run Error: Step {step_id} contains unsupported action '{action}'",
                    severity="CRITICAL",
                    recommendation="Limit execution steps to supported actions."
                ))
            if target not in supported_targets:
                results.append(SafetyValidationResult(
                    validator=self.__class__.__name__,
                    status="FAILED",
                    message=f"Dry-Run Error: Step {step_id} contains unsupported target '{target}'",
                    severity="CRITICAL",
                    recommendation="Limit execution steps to supported targets."
                ))

            # B. Check dependencies validity
            for dep_id in depends:
                if dep_id not in plan_step_ids:
                    results.append(SafetyValidationResult(
                        validator=self.__class__.__name__,
                        status="FAILED",
                        message=f"Dry-Run Error: Step {step_id} depends on non-existent step '{dep_id}'",
                        severity="CRITICAL",
                        recommendation="Correct step dependency mappings inside the planner."
                    ))

            # C. Check field references existence
            if target == "fields":
                key = payload.get("field_key")
                if action == "add_field":
                    if key:
                        planned_added_keys.add(key)
                elif action in {"update_field", "delete_field"}:
                    if key and key not in original_keys and key not in planned_added_keys:
                        results.append(SafetyValidationResult(
                            validator=self.__class__.__name__,
                            status="FAILED",
                            message=f"Dry-Run Error: Step {step_id} attempts to {action} non-existent field key '{key}'",
                            severity="CRITICAL",
                            recommendation="Ensure target fields exist before attempting modifications."
                        ))

        return results
