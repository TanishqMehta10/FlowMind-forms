from datetime import datetime
from pydantic import BaseModel, ConfigDict


class FormVersionCreate(BaseModel):
    version_number: int = 1


class FormVersionResponse(BaseModel):
    id: int
    form_id: int
    version_number: int
    is_published: bool
    published_at: datetime | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)