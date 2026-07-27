import re

def matches_naming_convention(text: str, convention: str) -> bool:
    """Checks if a string key matches preferred naming conventions."""
    if convention == "snake_case":
        return bool(re.match(r"^[a-z0-9_]+$", text))
    elif convention == "camelCase":
        return bool(re.match(r"^[a-z0-9]+([A-Z0-9][a-z0-9]*)*$", text))
    elif convention == "PascalCase":
        return bool(re.match(r"^[A-Z0-9][a-z0-9]*([A-Z0-9][a-z0-9]*)*$", text))
    return True
