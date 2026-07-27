from app.services.ai_engine.rules.base import BaseRule

class RuleRegistry:
    """
    Central registry for auto-discovery and management of Rule plugins.
    """
    def __init__(self):
        self._rules: list[BaseRule] = []

    def register(self, rule_cls):
        """
        Registers a rule class by instantiating it and appending to the rules list.
        """
        if not issubclass(rule_cls, BaseRule):
            raise TypeError(f"Rule class {rule_cls.__name__} must inherit from BaseRule")
        
        # Avoid registering duplicates
        for r in self._rules:
            if isinstance(r, rule_cls):
                return rule_cls
                
        self._rules.append(rule_cls())
        return rule_cls

    def get_all_rules(self) -> list[BaseRule]:
        """
        Returns all registered rule instances.
        """
        return self._rules

# Global singleton registry
registry = RuleRegistry()

def register_rule(rule_cls):
    """
    Class decorator to automatically register a rule with the global registry.
    """
    return registry.register(rule_cls)
