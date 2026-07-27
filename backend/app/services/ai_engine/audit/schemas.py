from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from typing import Optional, Dict, Any

class AIAuditEventCreate(BaseModel):
    event_id: str
    user_id: Optional[int] = None
    form_id: int
    draft_version_id: Optional[int] = None
    event_type: str
    event_status: str
    correlation_id: str
    metadata_json: Optional[Dict[str, Any]] = None

class AIAuditEventResponse(BaseModel):
    id: int
    event_id: str
    timestamp: datetime
    user_id: Optional[int]
    form_id: int
    draft_version_id: Optional[int]
    event_type: str
    event_status: str
    correlation_id: str
    metadata_json: Optional[Dict[str, Any]]

    model_config = ConfigDict(from_attributes=True)
