import re
from app.services.ai_engine.rules.base import BaseRule, RuleResult
from app.services.ai_engine.rules.registry import register_rule

@register_rule
class InvalidRegexRule(BaseRule):
    """Detects invalid regular expression validator strings."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        for f in fields:
            regex_pattern = f.get("validation_regex")
            if regex_pattern:
                try:
                    re.compile(regex_pattern)
                except re.error as e:
                    results.append(RuleResult(
                        rule_id="RULE_VAL_INVALID_REGEX",
                        category="validation",
                        severity="CRITICAL",
                        problem=f"Invalid regex pattern validator on field '{f.get('label')}': '{regex_pattern}'",
                        explanation=f"The regular expression pattern is malformed: {str(e)}.",
                        suggested_fix="Correct the regular expression syntax.",
                        auto_fixable=False,
                        source=self.__class__.__name__
                    ))
        return results

@register_rule
class InvalidNumericConstraintsRule(BaseRule):
    """Detects invalid min/max value configurations for numeric fields."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        for f in fields:
            ftype = f.get("field_type", "").strip().lower()
            if ftype == "number":
                min_val = f.get("min_value")
                max_val = f.get("max_value")
                
                if min_val is not None and max_val is not None:
                    try:
                        if float(min_val) > float(max_val):
                            results.append(RuleResult(
                                rule_id="RULE_VAL_NUMERIC_MIN_GT_MAX",
                                category="validation",
                                severity="HIGH",
                                problem=f"Invalid numeric constraints for '{f.get('label')}': Minimum ({min_val}) is greater than Maximum ({max_val})",
                                explanation="The minimum value constraint exceeds the maximum, creating an impossible validation state.",
                                suggested_fix="Ensure the minimum value is less than or equal to the maximum value constraint.",
                                auto_fixable=True,
                                source=self.__class__.__name__
                            ))
                    except (ValueError, TypeError):
                        results.append(RuleResult(
                            rule_id="RULE_VAL_NUMERIC_NON_NUMERIC_BOUNDS",
                            category="validation",
                            severity="MEDIUM",
                            problem=f"Non-numeric min/max constraints on field '{f.get('label')}'",
                            explanation="Min or Max value constraints contain non-numeric characters on a numeric field.",
                            suggested_fix="Define only numeric values for minimum and maximum constraints.",
                            auto_fixable=True,
                            source=self.__class__.__name__
                        ))
        return results

@register_rule
class InvalidDateConstraintsRule(BaseRule):
    """Detects invalid min/max date configurations (e.g. min_date > max_date)."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        from datetime import datetime
        
        for f in fields:
            ftype = f.get("field_type", "").strip().lower()
            if ftype == "date":
                min_date_str = f.get("min_date")
                max_date_str = f.get("max_date")
                
                if min_date_str and max_date_str:
                    try:
                        min_date = datetime.strptime(min_date_str, "%Y-%m-%d")
                        max_date = datetime.strptime(max_date_str, "%Y-%m-%d")
                        
                        if min_date > max_date:
                            results.append(RuleResult(
                                rule_id="RULE_VAL_DATE_MIN_GT_MAX",
                                category="validation",
                                severity="HIGH",
                                problem=f"Invalid date constraints on field '{f.get('label')}': Min Date ({min_date_str}) is after Max Date ({max_date_str})",
                                explanation="The date boundary constraints are overlapping, preventing valid inputs.",
                                suggested_fix="Adjust the date boundaries so that the minimum date is before the maximum date.",
                                auto_fixable=True,
                                source=self.__class__.__name__
                            ))
                    except ValueError:
                        results.append(RuleResult(
                            rule_id="RULE_VAL_DATE_INVALID_FORMAT",
                            category="validation",
                            severity="MEDIUM",
                            problem=f"Invalid date boundary string format on field '{f.get('label')}'",
                            explanation="Date constraints must match the YYYY-MM-DD format.",
                            suggested_fix="Correct the date boundary format to YYYY-MM-DD.",
                            auto_fixable=True,
                            source=self.__class__.__name__
                        ))
        return results

@register_rule
class InvalidFileUploadConfigurationRule(BaseRule):
    """Detects file fields with invalid sizes or missing extension filters."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        for f in fields:
            ftype = f.get("field_type", "").strip().lower()
            if ftype == "file":
                max_size_mb = f.get("max_file_size_mb")
                allowed_extensions = f.get("allowed_extensions", [])
                
                if max_size_mb is not None:
                    try:
                        if float(max_size_mb) <= 0:
                            results.append(RuleResult(
                                rule_id="RULE_VAL_FILE_INVALID_SIZE",
                                category="validation",
                                severity="HIGH",
                                problem=f"Invalid file size limit on field '{f.get('label')}': {max_size_mb} MB",
                                explanation="File size limits must be positive integer values (e.g. 10MB).",
                                suggested_fix="Set a positive non-zero file size limit.",
                                auto_fixable=True,
                                source=self.__class__.__name__
                            ))
                    except (ValueError, TypeError):
                        pass
                
                if not allowed_extensions:
                    results.append(RuleResult(
                        rule_id="RULE_VAL_FILE_MISSING_EXTENSIONS",
                        category="validation",
                        severity="MEDIUM",
                        problem=f"No allowed extensions configured for file field '{f.get('label')}'",
                        explanation="Unrestricted file extensions expose the upload pipeline to malicious binaries.",
                        suggested_fix="Define a list of allowed extensions (e.g., ['.pdf', '.png', '.jpg']).",
                        auto_fixable=True,
                        source=self.__class__.__name__
                    ))
        return results

@register_rule
class BrokenConditionalValidationRule(BaseRule):
    """Detects broken conditional validation rules referencing missing source/target fields."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        rules = form_snapshot.get("rules", [])
        
        existing_keys = {f.get("field_key", "").strip() for f in fields}
        
        for idx, r in enumerate(rules):
            src = r.get("source_field_key", "").strip()
            tgt = r.get("target_field_key", "").strip()
            
            if not src or src not in existing_keys:
                results.append(RuleResult(
                    rule_id="RULE_VAL_CONDITIONAL_BROKEN_SOURCE",
                    category="validation",
                    severity="CRITICAL",
                    problem=f"Broken conditional rule {idx}: Source key '{src}' does not exist in form fields",
                    explanation="A conditional validation rule references a non-existent trigger field.",
                    suggested_fix="Update the conditional rule to target an existing field key or delete the rule.",
                    auto_fixable=False,
                    source=self.__class__.__name__
                ))
                
            if not tgt or tgt not in existing_keys:
                results.append(RuleResult(
                    rule_id="RULE_VAL_CONDITIONAL_BROKEN_TARGET",
                    category="validation",
                    severity="CRITICAL",
                    problem=f"Broken conditional rule {idx}: Target key '{tgt}' does not exist in form fields",
                    explanation="A conditional validation rule references a non-existent target field to show or hide.",
                    suggested_fix="Update the conditional rule to target an existing field key or delete the rule.",
                    auto_fixable=False,
                    source=self.__class__.__name__
                ))
        return results
