import copy
from app.services.ai_engine.safety.base import BaseSafetyValidator, SafetyValidationResult
from app.services.ai_engine.safety.registry import register_safety_validator

@register_safety_validator
class StructuralValidator(BaseSafetyValidator):
    """
    Simulates the proposed execution plan in-memory and checks for structural inconsistencies
    such as key collisions, broken references, invalid ordering, or unmapped choices.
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
        
        # 1. Clone state and apply execution plan steps
        simulated_state = copy.deepcopy(form_snapshot)
        fields = simulated_state.setdefault("fields", [])
        rules = simulated_state.setdefault("rules", [])
        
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

        # 2. Check for empty keys/labels or duplicate keys
        keys_seen = set()
        labels_seen = set()
        for f in fields:
            key = f.get("field_key", "").strip()
            label = f.get("label", "").strip()
            
            if not key:
                results.append(SafetyValidationResult(
                    validator=self.__class__.__name__,
                    status="FAILED",
                    message="Structural Error: Field key is empty or missing in execution payload.",
                    severity="CRITICAL",
                    recommendation="Ensure all added/modified fields specify a valid field key."
                ))
            else:
                if key.lower() in keys_seen:
                    results.append(SafetyValidationResult(
                        validator=self.__class__.__name__,
                        status="FAILED",
                        message=f"Structural Conflict: Duplicate field key collision detected: '{key}'",
                        severity="CRITICAL",
                        recommendation="Assign unique field key attributes for every form input."
                    ))
                keys_seen.add(key.lower())
                
            if label:
                if label.lower() in labels_seen:
                    results.append(SafetyValidationResult(
                        validator=self.__class__.__name__,
                        status="WARNING",
                        message=f"UX Concern: Duplicate field label detected: '{f.get('label')}'",
                        severity="MEDIUM",
                        recommendation="Ensure labels clarify distinct inputs."
                    ))
                labels_seen.add(label.lower())

        # 3. Check for broken conditional logic rules mapping non-existent fields
        for idx, r in enumerate(rules):
            src = r.get("source_field_key", "").strip()
            tgt = r.get("target_field_key", "").strip()
            
            if src and src not in keys_seen:
                results.append(SafetyValidationResult(
                    validator=self.__class__.__name__,
                    status="FAILED",
                    message=f"Logic Error: Conditional rule {idx} references non-existent source key '{src}'",
                    severity="HIGH",
                    recommendation="Point the conditional trigger to an active field key."
                ))
                
            if tgt and tgt not in keys_seen:
                results.append(SafetyValidationResult(
                    validator=self.__class__.__name__,
                    status="FAILED",
                    message=f"Logic Error: Conditional rule {idx} references non-existent target key '{tgt}'",
                    severity="HIGH",
                    recommendation="Point the conditional target to an active field key."
                ))

        # 4. Check for choice mappings with empty options
        for f in fields:
            ftype = f.get("field_type", "").lower()
            if ftype in {"select", "radio", "checkbox"}:
                if not f.get("options", []):
                    results.append(SafetyValidationResult(
                        validator=self.__class__.__name__,
                        status="FAILED",
                        message=f"Structural Error: Option list is empty for multiple choice field '{f.get('label')}'",
                        severity="CRITICAL",
                        recommendation="Define at least one option value choice for this field."
                    ))

        return results
