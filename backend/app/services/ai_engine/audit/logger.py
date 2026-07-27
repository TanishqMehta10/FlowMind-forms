import logging
import json
from typing import Dict, Any

# Establish dedicated logger
logger = logging.getLogger("AI_AUDIT")
logger.setLevel(logging.INFO)

# Avoid adding multiple handlers if already configured
if not logger.handlers:
    ch = logging.StreamHandler()
    ch.setLevel(logging.INFO)
    formatter = logging.Formatter('[AI-AUDIT] %(asctime)s - %(levelname)s - %(message)s')
    ch.setFormatter(formatter)
    logger.addHandler(ch)

class AIAuditLogger:
    @staticmethod
    def log_event_info(event_type: str, status: str, correlation_id: str, form_id: int, details: Dict[str, Any]):
        """Logs standard structured audit info to Python logging system."""
        msg = {
            "event_type": event_type,
            "status": status,
            "correlation_id": correlation_id,
            "form_id": form_id,
            "details": details
        }
        logger.info(json.dumps(msg))

    @staticmethod
    def log_fallback(event_data_dict: dict, error_message: str):
        """Fallback logger called when database persistence crashes. Prevents losing audit trails."""
        logger.warning(
            f"AUDIT-DB-FAILURE: Database write failed. Reverting to fallback file/stdout logs. "
            f"Error: {error_message} | Event Payload: {json.dumps(event_data_dict)}"
        )
