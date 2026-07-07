from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class FormCreate(BaseModel):
    title: str
    description: Optional[str] = None


class FormResponse(BaseModel):
    id: int
    title: str
    description: Optional[str]
    owner_id: int
    status: str
    current_version: int
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True
    }