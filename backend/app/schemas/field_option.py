from datetime import datetime
from pydantic import BaseModel, ConfigDict


class FieldOptionCreate(BaseModel):
    label: str
    value: str
    sort_order: int = 1


class FieldOptionUpdate(BaseModel):
    label: str | None = None
    value: str | None = None
    sort_order: int | None = None


class FieldOptionResponse(BaseModel):
    id: int
    field_id: int
    label: str
    value: str
    sort_order: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
