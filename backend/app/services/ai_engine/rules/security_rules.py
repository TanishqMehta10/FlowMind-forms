from app.services.ai_engine.rules.base import BaseRule, RuleResult
from app.services.ai_engine.rules.registry import register_rule

@register_rule
class PasswordStoredAsTextRule(BaseRule):
    """Detects if password inputs are collected as raw visible text fields."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        for f in fields:
            label = f.get("label", "").lower()
            key = f.get("field_key", "").lower()
            ftype = f.get("field_type", "").lower()
            
            if "password" in label or "password" in key:
                if ftype == "text":
                    results.append(RuleResult(
                        rule_id="RULE_SEC_PASSWORD_AS_TEXT",
                        category="security",
                        severity="CRITICAL",
                        problem=f"Password field is set to plain text type: '{f.get('label')}'",
                        explanation="Collecting passwords in plain text fields exposes user credentials on screen and in network requests.",
                        suggested_fix="Change the input field validation or field type definition to mask the values.",
                        auto_fixable=False,
                        source=self.__class__.__name__
                    ))
        return results

@register_rule
class SensitiveFieldsMaskingRule(BaseRule):
    """Detects sensitive financial/personal numbers (SSN, PAN, Tax, Bank Card) without masking."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        sensitive_keywords = {"ssn", "pan", "gst", "aadhaar", "bank", "card_number", "passport", "social_security"}
        
        for f in fields:
            label = f.get("label", "").lower()
            key = f.get("field_key", "").lower()
            
            # Check if any sensitive keyword matches key or label
            is_sensitive = any(kw in label or kw in key for kw in sensitive_keywords)
            
            if is_sensitive:
                placeholder = f.get("placeholder", "")
                # If placeholder or details do not specify format masking
                if "mask" not in placeholder.lower() and "xxxx" not in placeholder.lower():
                    results.append(RuleResult(
                        rule_id="RULE_SEC_SENSITIVE_UNMASKED",
                        category="security",
                        severity="HIGH",
                        problem=f"Sensitive data field has no masking rules: '{f.get('label')}'",
                        explanation="Sensitive identifiers collected without masking rules risk visual exposure and shoulder-surfing theft.",
                        suggested_fix="Configure input mask placeholders (e.g. XXXX-XXXX-XXXX) to secure input rendering.",
                        auto_fixable=True,
                        source=self.__class__.__name__
                    ))
        return results

@register_rule
class MissingConsentCheckboxRule(BaseRule):
    """Detects forms collecting PII/sensitive info but missing a required privacy consent/agreement checkbox."""
    def evaluate(self, form_snapshot: dict) -> list[RuleResult]:
        results = []
        fields = form_snapshot.get("fields", [])
        
        pii_keywords = {"email", "phone", "address", "ssn", "pan", "passport", "medical", "birth"}
        
        has_pii = any(
            any(kw in f.get("label", "").lower() or kw in f.get("field_key", "").lower() for kw in pii_keywords)
            for f in fields
        )
        
        if has_pii:
            # Check if there is a consent/agreement field
            has_consent = any(
                "consent" in f.get("field_key", "").lower() or
                "agree" in f.get("field_key", "").lower() or
                "privacy" in f.get("field_key", "").lower()
                for f in fields
            )
            
            if not has_consent:
                results.append(RuleResult(
                    rule_id="RULE_SEC_MISSING_PRIVACY_CONSENT",
                    category="security",
                    severity="HIGH",
                    problem="PII data collection missing required Privacy Consent checkbox",
                    explanation="Under GDPR/privacy compliance policies, forms collecting personally identifiable info (PII) must request active user consent.",
                    suggested_fix="Add a required checkbox field mapping to user agreement/privacy policy acceptance.",
                    auto_fixable=True,
                    source=self.__class__.__name__
                ))
        return results
