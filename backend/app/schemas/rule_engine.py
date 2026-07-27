from typing import Any
from pydantic import BaseModel


class EvaluationRequest(BaseModel):
    """
    Pydantic schema representing the rule evaluation request payload.
    """
    form_version_id: int
    answers: dict[str, Any]


class EvaluationResponse(BaseModel):
    """
    Pydantic schema representing the rule evaluation response payload.
    """
    show: list[str]
    hide: list[str]
    enable: list[str]
    disable: list[str]
    require: list[str]
    optional: list[str]
