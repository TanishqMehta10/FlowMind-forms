from app.services.ai_engine.rules.base import BaseRule, RuleResult
from app.services.ai_engine.rules.registry import register_rule

@register_rule
class MissingPlaceholderRule(BaseRule):
    """Detects fields missing placeholder texts."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        for f in fields:
            ftype = f.get("field_type", "").strip().lower()
            # Checkholders are generally not needed for files or checkboxes, but useful for text/number/date
            if ftype in {"text", "textarea", "number", "date", "select"}:
                placeholder = f.get("placeholder", "").strip()
                if not placeholder:
                    results.append(RuleResult(
                        rule_id="RULE_UX_MISSING_PLACEHOLDER",
                        category="ux",
                        severity="LOW",
                        problem=f"Missing placeholder on field '{f.get('label')}'",
                        explanation="Input fields without placeholders lack visual prompt templates, decreasing UX completion efficiency.",
                        suggested_fix=f"Add a descriptive placeholder hint to the field '{f.get('label')}' (e.g. 'e.g. Enter value').",
                        auto_fixable=True,
                        source=self.__class__.__name__
                    ))
        return results

@register_rule
class MissingHelpTextRule(BaseRule):
    """Detects fields missing help texts or descriptions."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        for f in fields:
            # Check if field has an explanation/help text
            explanation = f.get("explanation", "").strip()
            if not explanation:
                results.append(RuleResult(
                    rule_id="RULE_UX_MISSING_HELP_TEXT",
                    category="ux",
                    severity="LOW",
                    problem=f"Missing help text / description on field '{f.get('label')}'",
                    explanation="Fields without descriptions do not communicate context or guidelines for user inputs.",
                    suggested_fix="Define a short descriptive tooltip or help text explaining the field requirement.",
                    auto_fixable=True,
                    source=self.__class__.__name__
                ))
        return results

@register_rule
class LongLabelsRule(BaseRule):
    """Detects excessively long labels (> 80 characters)."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        for f in fields:
            label = f.get("label", "").strip()
            if len(label) > 80:
                results.append(RuleResult(
                    rule_id="RULE_UX_LABEL_TOO_LONG",
                    category="ux",
                    severity="MEDIUM",
                    problem=f"Label too long: '{label[:40]}...'",
                    explanation="Labels exceeding 80 characters clutter the screen layout and look unprofessional.",
                    suggested_fix="Shorten the label text and move explanations or detailed questions into the help text/description field.",
                    auto_fixable=False,
                    source=self.__class__.__name__
                ))
        return results

@register_rule
class DuplicateWordingRule(BaseRule):
    """Detects duplicate consecutive words in labels (e.g. 'Please Please enter...')."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        import re
        pattern = re.compile(r"\b(\w+)\s+\1\b", re.IGNORECASE)
        
        for f in fields:
            label = f.get("label", "").strip()
            matches = pattern.findall(label)
            if matches:
                results.append(RuleResult(
                    rule_id="RULE_UX_DUPLICATE_WORDING",
                    category="ux",
                    severity="LOW",
                    problem=f"Duplicate consecutive wording found in field '{label}': '{matches[0]} {matches[0]}'",
                    explanation="Consecutive repeated words indicate editing oversights and reduce UX copy quality.",
                    suggested_fix="Remove the duplicate word from the label.",
                    auto_fixable=True,
                    source=self.__class__.__name__
                ))
        return results

@register_rule
class SectionGroupingRule(BaseRule):
    """Detects forms with many fields (>10) but no layout section heading fields."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        if len(fields) > 10:
            # Check if any field key or label suggests section/heading separators
            has_sections = any(
                "section" in f.get("field_type", "").lower() or
                "heading" in f.get("field_type", "").lower() or
                "section" in f.get("field_key", "").lower() or
                "header" in f.get("field_key", "").lower()
                for f in fields
            )
            
            if not has_sections:
                results.append(RuleResult(
                    rule_id="RULE_UX_POOR_SECTION_GROUPING",
                    category="ux",
                    severity="MEDIUM",
                    problem="Long form contains no section headings or page layout dividers",
                    explanation=f"The form contains {len(fields)} fields but lacks structural section divisions or headings. This increases user cognitive load.",
                    suggested_fix="Insert section dividers or header text to group related fields logically.",
                    auto_fixable=False,
                    source=self.__class__.__name__
                ))
        return results
