from typing import Any
from datetime import datetime
from pydantic import BaseModel


class SubmissionCreateRequest(BaseModel):
    """
    Pydantic schema representing the request body to submit form answers.
    """
    answers: dict[str, Any]


class SubmissionAnswerResponse(BaseModel):
    """
    Pydantic schema representing a single submitted answer.
    """
    field_key: str
    field_label: str
    field_type: str
    answer_value: str | None = None
    answer_json: Any | None = None

    class Config:
        from_attributes = True


class SubmissionResponse(BaseModel):
    """
    Pydantic schema representing the form submission summary and answers.
    """
    id: int
    form_id: int
    form_version_id: int
    status: str
    submitted_by: int | None = None
    ip_address: str | None = None
    user_agent: str | None = None
    submitted_at: datetime
    answers: list[SubmissionAnswerResponse]

    class Config:
        from_attributes = True
