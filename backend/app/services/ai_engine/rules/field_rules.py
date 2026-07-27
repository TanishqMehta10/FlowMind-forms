import re
from app.services.ai_engine.rules.base import BaseRule, RuleResult
from app.services.ai_engine.rules.registry import register_rule

@register_rule
class EmptyLabelsAndKeysRule(BaseRule):
    """Detects fields with missing or empty labels/field keys."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        for idx, f in enumerate(fields):
            label = f.get("label", "").strip()
            key = f.get("field_key", "").strip()
            
            if not label:
                results.append(RuleResult(
                    rule_id="RULE_FIELD_EMPTY_LABEL",
                    category="field",
                    severity="CRITICAL",
                    problem=f"Empty field label at index {idx}",
                    explanation="A field lacks a display label, making it invisible or unusable for end users.",
                    suggested_fix="Define a clear, descriptive label for this field.",
                    auto_fixable=False,
                    source=self.__class__.__name__
                ))
                
            if not key:
                results.append(RuleResult(
                    rule_id="RULE_FIELD_EMPTY_KEY",
                    category="field",
                    severity="CRITICAL",
                    problem=f"Empty field key at index {idx}",
                    explanation="A field lacks a backend field key database mapping, which causes form submission failures.",
                    suggested_fix="Define a unique, database-friendly field key (e.g. employee_name).",
                    auto_fixable=False,
                    source=self.__class__.__name__
                ))
                
        return results

@register_rule
class DuplicateLabelsAndKeysRule(BaseRule):
    """Detects fields with duplicate labels or keys."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        seen_labels = {}
        seen_keys = {}
        
        for idx, f in enumerate(fields):
            label = f.get("label", "").strip().lower()
            key = f.get("field_key", "").strip().lower()
            
            if label:
                if label in seen_labels:
                    results.append(RuleResult(
                        rule_id="RULE_FIELD_DUPLICATE_LABEL",
                        category="field",
                        severity="HIGH",
                        problem=f"Duplicate field label found: '{f.get('label')}'",
                        explanation=f"Multiple fields share the same label '{f.get('label')}', which creates user confusion and database ambiguity.",
                        suggested_fix=f"Rename the field label to be unique.",
                        auto_fixable=False,
                        source=self.__class__.__name__
                    ))
                seen_labels[label] = idx
                
            if key:
                if key in seen_keys:
                    results.append(RuleResult(
                        rule_id="RULE_FIELD_DUPLICATE_KEY",
                        category="field",
                        severity="CRITICAL",
                        problem=f"Duplicate field key found: '{f.get('field_key')}'",
                        explanation=f"Multiple fields map to the database column '{f.get('field_key')}', causing data corruption on submit.",
                        suggested_fix=f"Change the field key to be unique.",
                        auto_fixable=False,
                        source=self.__class__.__name__
                    ))
                seen_keys[key] = idx
                
        return results

@register_rule
class InvalidFieldNamesRule(BaseRule):
    """Detects invalid field keys that contain special characters or spaces."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        # Only allow alphanumeric and underscores
        pattern = re.compile(r"^[a-zA-Z0-9_]+$")
        
        for f in fields:
            key = f.get("field_key", "").strip()
            if key and not pattern.match(key):
                results.append(RuleResult(
                    rule_id="RULE_FIELD_INVALID_KEY_FORMAT",
                    category="field",
                    severity="HIGH",
                    problem=f"Invalid character in field key: '{key}'",
                    explanation="Field keys must only contain letters, numbers, and underscores for database mapping safety.",
                    suggested_fix="Change the field key to use alphanumeric characters and underscores only (no spaces or hyphens).",
                    auto_fixable=True,
                    source=self.__class__.__name__
                ))
        return results

@register_rule
class UnsupportedFieldTypesRule(BaseRule):
    """Detects fields with unsupported types."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        supported = {"text", "textarea", "number", "select", "checkbox", "radio", "date", "file"}
        
        for f in fields:
            ftype = f.get("field_type", "").strip().lower()
            if ftype and ftype not in supported:
                results.append(RuleResult(
                    rule_id="RULE_FIELD_UNSUPPORTED_TYPE",
                    category="field",
                    severity="CRITICAL",
                    problem=f"Unsupported field type: '{f.get('field_type')}' for field '{f.get('label')}'",
                    explanation=f"The type '{f.get('field_type')}' is not supported by the form builder components.",
                    suggested_fix="Change the field type to one of: text, textarea, number, select, checkbox, radio, date, file.",
                    auto_fixable=False,
                    source=self.__class__.__name__
                ))
        return results

@register_rule
class EmptyOptionsGroupsRule(BaseRule):
    """Detects select, radio, and checkbox fields with empty option arrays."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        choice_types = {"select", "radio", "checkbox"}
        
        for f in fields:
            ftype = f.get("field_type", "").strip().lower()
            if ftype in choice_types:
                options = f.get("options", [])
                if not options:
                    results.append(RuleResult(
                        rule_id="RULE_FIELD_EMPTY_OPTIONS",
                        category="field",
                        severity="CRITICAL",
                        problem=f"Empty option choices for {ftype} field: '{f.get('label')}'",
                        explanation=f"A multiple choice {ftype} field has no options defined, making it impossible for users to complete.",
                        suggested_fix="Add at least one option choice value for this field.",
                        auto_fixable=False,
                        source=self.__class__.__name__
                    ))
        return results

@register_rule
class InvalidDefaultValuesRule(BaseRule):
    """Detects default values that do not match configured option values for select/radio groups."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        for f in fields:
            ftype = f.get("field_type", "").strip().lower()
            default = f.get("default_value")
            
            if default is not None and str(default).strip() != "":
                if ftype in {"select", "radio"}:
                    options = f.get("options", [])
                    option_values = {str(opt.get("value")).strip() for opt in options}
                    
                    if option_values and str(default).strip() not in option_values:
                        results.append(RuleResult(
                            rule_id="RULE_FIELD_INVALID_DEFAULT_VALUE",
                            category="field",
                            severity="MEDIUM",
                            problem=f"Default value '{default}' is not a valid option for field '{f.get('label')}'",
                            explanation=f"The default value '{default}' does not match any of the configured option choice values: {list(option_values)}.",
                            suggested_fix="Set the default value to match one of the option values, or clear the default value.",
                            auto_fixable=True,
                            source=self.__class__.__name__
                        ))
        return results
