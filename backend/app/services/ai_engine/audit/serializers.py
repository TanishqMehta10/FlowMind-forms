import json
from typing import Any, Dict

class AIAuditSerializer:
    @staticmethod
    def serialize_metadata(data: Any) -> Dict[str, Any]:
        """
        Converts input details (dicts, exceptions, objects) into JSON-safe dictionaries.
        Guarantees that serialization issues never cause audit failure exceptions.
        """
        if data is None:
            return {}
        
        # If it's already a dictionary, convert keys/values safely
        if isinstance(data, dict):
            safe_dict = {}
            for k, v in data.items():
                try:
                    # Test JSON serialization
                    json.dumps(v)
                    safe_dict[str(k)] = v
                except (TypeError, OverflowError):
                    safe_dict[str(k)] = str(v)
            return safe_dict
            
        if isinstance(data, Exception):
            return {
                "error_class": data.__class__.__name__,
                "error_message": str(data)
            }

        try:
            # Fallback string coercion check
            return {"raw_value": str(data)}
        except Exception:
            return {"serialization_error": "Failed to serialize audit payload."}
