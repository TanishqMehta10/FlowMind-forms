from app.services.ai_engine.safety.base import BaseSafetyValidator

class SafetyValidatorRegistry:
    """
    Central registry managing auto-discovery and loading of Safety Validators.
    """
    def __init__(self):
        self._validators: list[BaseSafetyValidator] = []

    def register(self, validator_cls):
        """
        Registers a safety validator class by instantiating it.
        """
        if not issubclass(validator_cls, BaseSafetyValidator):
            raise TypeError(f"Safety validator {validator_cls.__name__} must inherit from BaseSafetyValidator")
        
        # Avoid duplicate registrations
        for v in self._validators:
            if isinstance(v, validator_cls):
                return validator_cls
                
        self._validators.append(validator_cls())
        return validator_cls

    def get_all_validators(self) -> list[BaseSafetyValidator]:
        """
        Returns all registered validator instances.
        """
        return self._validators

# Global singleton registry
registry = SafetyValidatorRegistry()

def register_safety_validator(validator_cls):
    """
    Class decorator to automatically register a safety validator with the global registry.
    """
    return registry.register(validator_cls)
