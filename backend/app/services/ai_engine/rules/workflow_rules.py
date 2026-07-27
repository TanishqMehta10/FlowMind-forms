from app.services.ai_engine.rules.base import BaseRule, RuleResult
from app.services.ai_engine.rules.registry import register_rule

@register_rule
class MissingWorkflowRule(BaseRule):
    """Detects forms that lack an associated active workflow definition."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        workflow = form_snapshot.get("workflow")
        
        if not workflow:
            results.append(RuleResult(
                rule_id="RULE_WF_MISSING_WORKFLOW",
                category="workflow",
                severity="HIGH",
                problem="No workflow defined for this form template",
                explanation="Forms without workflows receive responses but do not trigger any automation or approval task pipelines.",
                suggested_fix="Configure a default active workflow with at least one approval or review step.",
                auto_fixable=True,
                source=self.__class__.__name__
            ))
        return results

@register_rule
class UnassignedApprovalStepRule(BaseRule):
    """Detects approval steps that lack assigned users or roles."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        workflow = form_snapshot.get("workflow")
        
        if workflow:
            steps = workflow.get("steps", [])
            for idx, step in enumerate(steps):
                step_type = step.get("step_type", "").lower()
                if step_type == "approval":
                    assignee_type = step.get("assignee_type", "none").lower()
                    user = step.get("assigned_to_user") or step.get("assigned_user_id")
                    role = step.get("assigned_to_role") or step.get("assigned_role")
                    
                    # If assignee type is none, or user/role is missing when it shouldn't be
                    if assignee_type == "none" or (not user and not role):
                        results.append(RuleResult(
                            rule_id="RULE_WF_UNASSIGNED_APPROVAL_STEP",
                            category="workflow",
                            severity="CRITICAL",
                            problem=f"Approval step lacks an assignee: '{step.get('name')}' at index {idx}",
                            explanation="Approval tasks require a specific user or role assignment to be claimed and resolved.",
                            suggested_fix="Configure a user or target role assignee for this step.",
                            auto_fixable=False,
                            source=self.__class__.__name__
                        ))
        return results

@register_rule
class MissingNotificationStepsRule(BaseRule):
    """Detects workflows that lack email or notification alert actions."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        workflow = form_snapshot.get("workflow")
        
        if workflow:
            steps = workflow.get("steps", [])
            # Check if there is an email or webhook step
            has_notification = any(
                s.get("step_type", "").lower() in {"email", "webhook", "notification"}
                for s in steps
            )
            
            if not has_notification:
                results.append(RuleResult(
                    rule_id="RULE_WF_MISSING_NOTIFICATIONS",
                    category="workflow",
                    severity="LOW",
                    problem="No automated email or notification alerts configured in the workflow",
                    explanation="Workflows without alert notification steps do not notify stakeholders or submitters upon completion.",
                    suggested_fix="Add an email notification or webhook alert step to the workflow pipeline.",
                    auto_fixable=True,
                    source=self.__class__.__name__
                ))
        return results

@register_rule
class InvalidWorkflowConfigRule(BaseRule):
    """Detects workflows with duplicate orders or empty steps."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        workflow = form_snapshot.get("workflow")
        
        if workflow:
            steps = workflow.get("steps", [])
            if not steps:
                results.append(RuleResult(
                    rule_id="RULE_WF_EMPTY_STEPS",
                    category="workflow",
                    severity="HIGH",
                    problem="Workflow definition has no configured steps",
                    explanation="The workflow is defined but has an empty sequence of steps, which halts execution on submit.",
                    suggested_fix="Add at least one review or task execution step to the workflow.",
                    auto_fixable=False,
                    source=self.__class__.__name__
                ))
            else:
                seen_orders = set()
                for idx, step in enumerate(steps):
                    order = step.get("sort_order") or step.get("step_order")
                    if order is not None:
                        if order in seen_orders:
                            results.append(RuleResult(
                                rule_id="RULE_WF_DUPLICATE_STEP_ORDER",
                                category="workflow",
                                severity="HIGH",
                                problem=f"Duplicate execution step order found at step index {idx}: Order {order}",
                                explanation="Multiple steps share the same sequence order value, creating transition execution ambiguities.",
                                suggested_fix="Ensure all workflow step sequence order index numbers are unique.",
                                auto_fixable=True,
                                source=self.__class__.__name__
                            ))
                        seen_orders.add(order)
        return results
