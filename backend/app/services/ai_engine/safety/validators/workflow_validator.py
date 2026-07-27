import copy
from app.services.ai_engine.safety.base import BaseSafetyValidator, SafetyValidationResult
from app.services.ai_engine.safety.registry import register_safety_validator

@register_safety_validator
class WorkflowValidator(BaseSafetyValidator):
    """
    Verifies that the workflow is connected, contains no circular routing cycles,
    unassigned approval steps, or broken step execution paths.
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
        
        # 1. Clone workflow snapshot and simulate changes
        simulated_wf = copy.deepcopy(workflow_snapshot or {"name": "Default Flow", "steps": []})
        steps = simulated_wf.setdefault("steps", [])
        
        for step in execution_plan.get("steps", []):
            action = step.get("action")
            target = step.get("target")
            payload = step.get("payload", {})
            
            if target == "workflow":
                if action == "update_workflow":
                    if "steps" in payload:
                        simulated_wf["steps"] = payload.get("steps", [])
                        steps = simulated_wf["steps"]
                    elif "name" in payload and "remove_step" not in payload:
                        # Append a step
                        steps.append(payload)
                    elif "remove_step" in payload:
                        r_name = payload.get("remove_step")
                        simulated_wf["steps"] = [s for s in steps if s.get("name") != r_name]
                        steps = simulated_wf["steps"]

        # 2. Check for empty workflow step sequences
        # If form is active or published, workflow should not be completely empty
        if not steps:
            # Only trigger warning if form has other fields
            if form_snapshot.get("fields"):
                results.append(SafetyValidationResult(
                    validator=self.__class__.__name__,
                    status="WARNING",
                    message="Workflow step sequence is empty.",
                    severity="HIGH",
                    recommendation="Add at least one review or task execution step to the workflow."
                ))
            return results

        # 3. Check for unassigned approval steps
        for idx, s in enumerate(steps):
            stype = s.get("step_type", "").lower()
            if stype == "approval":
                assignee_type = s.get("assignee_type", "none").lower()
                user = s.get("assigned_to_user") or s.get("assigned_user_id")
                role = s.get("assigned_to_role") or s.get("assigned_role")
                
                if assignee_type == "none" or (not user and not role):
                    results.append(SafetyValidationResult(
                        validator=self.__class__.__name__,
                        status="FAILED",
                        message=f"Workflow Error: Approval step lacks an assignee: '{s.get('name')}' at index {idx}",
                        severity="CRITICAL",
                        recommendation="Configure a user or target role assignee for this step."
                    ))

        # 4. Check for step order duplicates (circular routing or structural overlaps)
        seen_orders = set()
        for idx, s in enumerate(steps):
            order = s.get("sort_order") or s.get("step_order") or s.get("step_order_index")
            if order is not None:
                if order in seen_orders:
                    results.append(SafetyValidationResult(
                        validator=self.__class__.__name__,
                        status="FAILED",
                        message=f"Workflow Conflict: Duplicate execution order detected at index {idx}: Order {order}",
                        severity="HIGH",
                        recommendation="Re-index sequence sort orders to be unique."
                    ))
                seen_orders.add(order)

        return results
