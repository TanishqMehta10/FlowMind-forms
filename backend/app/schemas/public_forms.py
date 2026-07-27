from typing import Any
from pydantic import BaseModel


class PublishRequest(BaseModel):
    """
    Pydantic schema representing the request body to publish a form.
    """
    version_id: int


class PublicFormOptionResponse(BaseModel):
    """
    Pydantic schema representing public field options.
    """
    label: str
    value: str
    sort_order: int

    class Config:
        from_attributes = True


class PublicFormFieldResponse(BaseModel):
    """
    Pydantic schema representing public fields.
    """
    label: str
    field_key: str
    field_type: str
    placeholder: str | None = None
    default_value: str | None = None
    is_required: bool
    sort_order: int
    options: list[PublicFormOptionResponse]

    class Config:
        from_attributes = True


class PublicFormRuleResponse(BaseModel):
    """
    Pydantic schema representing public rules mapping source/target field keys.
    """
    source_field_key: str
    target_field_key: str
    operator: str
    comparison_value: str | None = None
    action_type: str
    execution_order: int
    is_active: bool

    class Config:
        from_attributes = True


class PublicFormVersionResponse(BaseModel):
    """
    Pydantic schema representing the public form version details.
    """
    version_number: int
    fields: list[PublicFormFieldResponse]
    rules: list[PublicFormRuleResponse]

    class Config:
        from_attributes = True


class PublicFormResponse(BaseModel):
    """
    Pydantic schema representing the complete frontend-ready public form metadata and structure.
    """
    title: str
    description: str | None = None
    slug: str
    published_version: PublicFormVersionResponse

    class Config:
        from_attributes = True
