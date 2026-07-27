from app.services.ai_engine.rules.base import BaseRule, RuleResult
from app.services.ai_engine.rules.registry import register_rule

@register_rule
class PoorDescriptionsRule(BaseRule):
    """Detects fields with descriptions that are too short or duplicate the label exactly."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        for f in fields:
            label = f.get("label", "").strip()
            desc = f.get("explanation", "").strip()
            
            if desc:
                if len(desc) < 5:
                    results.append(RuleResult(
                        rule_id="RULE_ACC_DESCRIPTION_TOO_SHORT",
                        category="accessibility",
                        severity="LOW",
                        problem=f"A11y: Description is too short on field '{label}'",
                        explanation="Accessibility descriptions must provide meaningful context for screen readers. Short placeholder words (e.g. 'desc') are unhelpful.",
                        suggested_fix="Elaborate the description to describe the input format or operational requirement.",
                        auto_fixable=False,
                        source=self.__class__.__name__
                    ))
                elif desc.lower() == label.lower():
                    results.append(RuleResult(
                        rule_id="RULE_ACC_DESCRIPTION_DUPLICATES_LABEL",
                        category="accessibility",
                        severity="LOW",
                        problem=f"A11y: Description duplicates label text on field '{label}'",
                        explanation="Having the accessibility description duplicate the label text is redundant and provides no additional value for screen readers.",
                        suggested_fix="Define a descriptive tooltip or guidelines that explain what the field is for, rather than restating the label.",
                        auto_fixable=True,
                        source=self.__class__.__name__
                    ))
        return results

@register_rule
class MissingRequiredIndicatorsRule(BaseRule):
    """Detects required fields with missing required markings/indicators."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        for f in fields:
            is_req = f.get("is_required", False)
            if is_req:
                label = f.get("label", "").strip()
                # If a required field lacks a star/indicator or explanation guidelines
                if not label.endswith("*") and not f.get("placeholder") and not f.get("explanation"):
                    results.append(RuleResult(
                        rule_id="RULE_ACC_MISSING_REQUIRED_INDICATOR",
                        category="accessibility",
                        severity="MEDIUM",
                        problem=f"A11y: Missing visual required indicator on field '{label}'",
                        explanation="The field is required, but there is no explicit visual indicator or description informing screen readers.",
                        suggested_fix="Add helper instructions or ensure a standard indicator is appended.",
                        auto_fixable=True,
                        source=self.__class__.__name__
                    ))
        return results

@register_rule
class KeyboardNavigationRule(BaseRule):
    """Detects keyboard navigation sequence errors caused by out-of-order sort values."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        orders = [f.get("sort_order", 0) for f in fields if f.get("sort_order") is not None]
        # Check if sort orders are not in ascending sequence
        if orders != sorted(orders):
            results.append(RuleResult(
                rule_id="RULE_ACC_KEYBOARD_NAVIGATION_ORDER",
                category="accessibility",
                severity="MEDIUM",
                problem="Inconsistent keyboard tab order index alignment",
                explanation="Field tab ordering/sorting contains non-sequential indexes. Screen readers and keyboard navigation users traverse fields out-of-order.",
                suggested_fix="Reset sorting sequence indexes in ascending order.",
                auto_fixable=True,
                source=self.__class__.__name__
            ))
        return results
