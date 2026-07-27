from app.services.ai_engine.safety.base import BaseSafetyValidator, SafetyValidationResult
from app.services.ai_engine.safety.registry import register_safety_validator

@register_safety_validator
class PermissionValidator(BaseSafetyValidator):
    """
    Verifies that the executing user possesses adequate form/workflow editing rights,
    AI execution permissions, and project owner context permissions.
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
        
        # 1. Edit forms check
        if not user_context.get("can_edit_forms", False):
            results.append(SafetyValidationResult(
                validator=self.__class__.__name__,
                status="FAILED",
                message="User is unauthorized to edit form configurations.",
                severity="CRITICAL",
                recommendation="Assign form editor role privileges to this user."
            ))
            
        # 2. Edit workflows check
        # Inspect steps inside the execution plan to see if workflow targets are modified
        has_wf_changes = any(s.get("target") == "workflow" for s in execution_plan.get("steps", []))
        if has_wf_changes and not user_context.get("can_edit_workflows", False):
            results.append(SafetyValidationResult(
                validator=self.__class__.__name__,
                status="FAILED",
                message="User is unauthorized to edit workflow step routing.",
                severity="CRITICAL",
                recommendation="Assign workflow administrator role privileges to this user."
            ))

        # 3. AI Execution permission check
        if not user_context.get("has_ai_execution_permission", False):
            results.append(SafetyValidationResult(
                validator=self.__class__.__name__,
                status="FAILED",
                message="User lacks execution permissions for AI plan updates.",
                severity="CRITICAL",
                recommendation="Request AI Copilot execution access from the security administrator."
            ))

        # 4. Project Ownership / Role check
        # Require user to be owner OR admin/manager to apply changes
        is_owner = user_context.get("is_owner", False)
        role = user_context.get("role", "viewer").lower()
        if not is_owner and role not in {"admin", "manager"}:
            results.append(SafetyValidationResult(
                validator=self.__class__.__name__,
                status="WARNING",
                message="User does not own this project or hold administrative role overrides.",
                severity="HIGH",
                recommendation="Have the project owner approve or apply these suggestions."
            ))

        return results
