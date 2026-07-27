from app.services.ai_engine.rules.base import BaseRule, RuleResult
from app.services.ai_engine.rules.registry import register_rule

@register_rule
class EmployeeIdRequiredRule(BaseRule):
    """Detects if an Employee ID field is present but not marked as required."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        for f in fields:
            label = f.get("label", "").lower()
            key = f.get("field_key", "").lower()
            is_req = f.get("is_required", False)
            
            if "employee" in label and "id" in label or "employee_id" in key:
                if not is_req:
                    results.append(RuleResult(
                        rule_id="RULE_BUS_EMPLOYEE_ID_OPTIONAL",
                        category="business",
                        severity="MEDIUM",
                        problem=f"Employee ID field is optional: '{f.get('label')}'",
                        explanation="Employee ID fields should generally be required to verify requesting user identities and automate ERP routing.",
                        suggested_fix="Mark the Employee ID field as required.",
                        auto_fixable=True,
                        source=self.__class__.__name__
                    ))
        return results

@register_rule
class EmailValidationRule(BaseRule):
    """Detects if an email input field lacks proper email formatting/regex constraints."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        for f in fields:
            label = f.get("label", "").lower()
            key = f.get("field_key", "").lower()
            regex = f.get("validation_regex", "")
            
            if "email" in label or "email" in key:
                # Check if standard email regex pattern or validation configuration is missing
                # A standard check: does it contain "@" or domain validation checks?
                if not regex or "@" not in regex:
                    results.append(RuleResult(
                        rule_id="RULE_BUS_EMAIL_VALIDATION_MISSING",
                        category="business",
                        severity="HIGH",
                        problem=f"Email field lacks format validation: '{f.get('label')}'",
                        explanation="Email inputs without format validation pattern constraints allow users to submit dummy or malformed domains.",
                        suggested_fix="Apply email format validator pattern (e.g. ^[^@]+@[^@]+\\.[^@]+$).",
                        auto_fixable=True,
                        source=self.__class__.__name__
                    ))
        return results

@register_rule
class PhoneValidationRule(BaseRule):
    """Detects if a phone number field lacks numeric formatting constraints."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        for f in fields:
            label = f.get("label", "").lower()
            key = f.get("field_key", "").lower()
            regex = f.get("validation_regex", "")
            
            if "phone" in label or "phone" in key or "mobile" in label or "mobile" in key:
                if not regex:
                    results.append(RuleResult(
                        rule_id="RULE_BUS_PHONE_VALIDATION_MISSING",
                        category="business",
                        severity="MEDIUM",
                        problem=f"Phone number field lacks format constraints: '{f.get('label')}'",
                        explanation="Collecting phone numbers as unconstrained text fields results in inconsistent or malformed records.",
                        suggested_fix="Apply numerical regex or phone constraints validator pattern.",
                        auto_fixable=True,
                        source=self.__class__.__name__
                    ))
        return results

@register_rule
class AmountFieldNumericRule(BaseRule):
    """Detects if a currency/amount/price field is not configured as a numeric input type."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        amt_keywords = {"amount", "price", "total", "cost", "salary", "expense"}
        
        for f in fields:
            label = f.get("label", "").lower()
            key = f.get("field_key", "").lower()
            ftype = f.get("field_type", "").lower()
            
            is_amt = any(kw in label or kw in key for kw in amt_keywords)
            
            if is_amt:
                if ftype != "number":
                    results.append(RuleResult(
                        rule_id="RULE_BUS_AMOUNT_NON_NUMERIC",
                        category="business",
                        severity="HIGH",
                        problem=f"Amount/currency field is not set to numeric type: '{f.get('label')}'",
                        explanation="Amount inputs collected as plain text prevent budget arithmetic operations and workflow comparisons.",
                        suggested_fix="Change the field type to number.",
                        auto_fixable=True,
                        source=self.__class__.__name__
                    ))
        return results
