from datetime import datetime
from pydantic import BaseModel


class FieldCreate(BaseModel):
    label: str
    field_key: str
    field_type: str
    placeholder: str | None = None
    default_value: str | None = None
    is_required: bool = False
    sort_order: int = 1


class FieldResponse(BaseModel):
    id: int
    form_version_id: int
    label: str
    field_key: str
    field_type: str
    placeholder: str | None
    default_value: str | None
    is_required: bool
    sort_order: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True