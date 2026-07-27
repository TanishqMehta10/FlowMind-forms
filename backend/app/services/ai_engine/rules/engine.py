from app.services.ai_engine.rules.base import RuleResult
from app.services.ai_engine.rules.registry import registry

class DeterministicRuleEngine:
    """
    Production-grade Rule Engine orchestrating execution of all registered rule plugins.
    Ensures rapid, predictable, in-memory analysis without network/database requests.
    """
    def __init__(self):
        # Discover and hold rules
        self.rules = registry.get_all_rules()

    def analyze(self, form_snapshot: dict) -> list[RuleResult]:
        """
        Runs all registered rules against the provided form snapshot configuration.
        Returns a list of accumulated RuleResult violations.
        """
        all_violations: list[RuleResult] = []
        
        for rule in self.rules:
            try:
                violations = rule.evaluate(form_snapshot)
                if violations:
                    all_violations.extend(violations)
            except Exception as e:
                # Log evaluation error from a specific plugin without crashing other rules
                import logging
                logging.getLogger("AI_ENGINE").error(
                    f"Rule plugin {rule.__class__.__name__} failed evaluation: {str(e)}"
                )
                
        return all_violations
