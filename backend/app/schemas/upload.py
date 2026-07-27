from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class UploadResponse(BaseModel):
    id: int
    filename: str
    original_filename: str
    mime_type: str
    size: int
    uploaded_by: Optional[int]
    created_at: datetime

    model_config = {
        "from_attributes": True
    }
