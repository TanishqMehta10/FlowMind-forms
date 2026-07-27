import re
from datetime import datetime
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.form import Form
from app.models.form_version import FormVersion
from app.models.field import Field
from app.models.field_option import FieldOption
from app.models.conditional_rule import ConditionalRule
from app.exceptions.custom_exceptions import AppException


def generate_slug(title: str, db: Session) -> str:
    """
    Generates a unique, URL-friendly slug from a form title.
    If the slug already exists, appends sequential numbers (e.g., -1, -2).
    """
    slug = title.strip().lower()
    # Replace non-alphanumeric characters with hyphens
    slug = re.sub(r"[^a-z0-9]+", "-", slug)
    slug = slug.strip("-")

    if not slug:
        slug = "form"

    base_slug = slug
    counter = 1
    while True:
        exists = db.query(Form).filter(Form.slug == slug).first()
        if not exists:
            break
        slug = f"{base_slug}-{counter}"
        counter += 1

    return slug


def publish_form(db: Session, form_id: int, version_id: int) -> Form:
    """
    Publishes a specific version of a form.

    Performs comprehensive configuration validations:
    - Form must exist.
    - Form must not already be published.
    - Specified version must exist and belong to the form.
    - Specified version must contain at least one field.
    - Fields requiring options (dropdown, select, radio, checkbox) must have options.
    - All conditional rules in the version must refer to valid fields in the version.
    - There must be no duplicate field keys.
    """
    # 1. Fetch form
    form = db.query(Form).filter(Form.id == form_id).first()
    if not form:
        raise AppException("Form not found", status_code=404)

    if form.is_archived:
        raise AppException("Archived forms cannot be edited", status_code=400)

    # 2. Check if already published
    if form.is_public:
        raise AppException("Form is already published", status_code=400)

    # 3. Fetch and validate version
    version = db.query(FormVersion).filter(FormVersion.id == version_id).first()
    if not version:
        raise AppException("Form version not found", status_code=400)

    if version.form_id != form_id:
        raise AppException("Form version does not belong to this form", status_code=400)

    # 3.5. Validate form has title
    if not form.title or not form.title.strip():
        raise AppException("Form title is required", status_code=400)

    # 3.6. Validate workflow exists and has at least one stage
    from app.models.workflow import WorkflowDefinition, WorkflowStep
    workflow = db.query(WorkflowDefinition).filter(
        WorkflowDefinition.form_id == form_id,
        WorkflowDefinition.is_active == True
    ).order_by(WorkflowDefinition.version_number.desc()).first()
    if not workflow:
        raise AppException("This form cannot be published because no workflow has been configured.", status_code=400)

    active_steps = db.query(WorkflowStep).filter(
        WorkflowStep.workflow_definition_id == workflow.id,
        WorkflowStep.is_active == True
    ).all()
    if not active_steps:
        raise AppException("This form cannot be published because no workflow has been configured.", status_code=400)

    # 4. Fetch and validate fields
    fields = db.query(Field).filter(Field.form_version_id == version_id).all()
    if not fields:
        raise AppException("Form version has no fields", status_code=400)

    # 5. Check for duplicate field keys
    field_keys = [f.field_key for f in fields]
    if len(field_keys) != len(set(field_keys)):
        raise AppException("Duplicate field keys detected in form version", status_code=400)

    # 6. Validate option-requiring fields have options
    option_requiring_types = {"dropdown", "select", "radio", "checkbox"}
    option_requiring_fields = [f for f in fields if f.field_type in option_requiring_types]
    if option_requiring_fields:
        field_ids = [f.id for f in option_requiring_fields]
        options_count_map = {fid: 0 for fid in field_ids}
        options = db.query(FieldOption).filter(FieldOption.field_id.in_(field_ids)).all()
        for opt in options:
            options_count_map[opt.field_id] += 1
        for f in option_requiring_fields:
            if options_count_map[f.id] == 0:
                raise AppException(f"Field '{f.label}' ({f.field_key}) requires options", status_code=400)

    # 7. Validate conditional rules reference valid fields
    rules = db.query(ConditionalRule).filter(
        ConditionalRule.form_version_id == version_id,
        ConditionalRule.is_active == True
    ).all()
    field_ids_set = {f.id for f in fields}
    for rule in rules:
        if rule.source_field_id not in field_ids_set or rule.target_field_id not in field_ids_set:
            raise AppException("Conditional rule references invalid field in version", status_code=400)

    # 8. Complete publishing configuration
    try:
        if not form.slug:
            form.slug = generate_slug(form.title, db)
        form.is_public = True
        form.published_version_id = version_id
        form.published_at = datetime.utcnow()
        form.status = "published"

        db.commit()
        db.refresh(form)
        return form
    except Exception:
        db.rollback()
        raise


def unpublish_form(db: Session, form_id: int) -> Form:
    """
    Unpublishes a form, setting is_public=False.
    """
    form = db.query(Form).filter(Form.id == form_id).first()
    if not form:
        raise AppException("Form not found", status_code=404)

    if form.is_archived:
        raise AppException("Archived forms cannot be edited", status_code=400)

    if not form.is_public:
        raise AppException("Form is not published", status_code=400)

    try:
        form.is_public = False
        form.published_version_id = None
        form.published_at = None
        form.status = "draft"

        db.commit()
        db.refresh(form)
        return form
    except Exception:
        db.rollback()
        raise


def get_public_form(db: Session, slug_or_token: str) -> dict:
    """
    Retrieves the public form configuration using optimal loading strategies to avoid N+1 queries.
    Maps internal database IDs to field keys in rules.
    """
    form = (
        db.query(Form)
        .options(
            joinedload(Form.published_version).options(
                selectinload(FormVersion.fields).selectinload(Field.options),
                selectinload(FormVersion.rules)
            )
        )
        .filter(
            or_(Form.slug == slug_or_token, Form.share_token == slug_or_token),
            Form.is_public == True
        )
        .first()
    )

    if not form:
        raise AppException("Public Form not found", status_code=404)

    # Map field IDs to field keys for rule payload formatting
    fields_map = {f.id: f.field_key for f in form.published_version.fields}

    formatted_fields = []
    for f in form.published_version.fields:
        formatted_fields.append({
            "label": f.label,
            "field_key": f.field_key,
            "field_type": f.field_type,
            "placeholder": f.placeholder,
            "default_value": f.default_value,
            "is_required": f.is_required,
            "sort_order": f.sort_order,
            "options": [
                {
                    "label": opt.label,
                    "value": opt.value,
                    "sort_order": opt.sort_order
                }
                for opt in f.options
            ]
        })

    formatted_rules = []
    for r in form.published_version.rules:
        if r.source_field_id in fields_map and r.target_field_id in fields_map:
            formatted_rules.append({
                "source_field_key": fields_map[r.source_field_id],
                "target_field_key": fields_map[r.target_field_id],
                "operator": r.operator,
                "comparison_value": r.comparison_value,
                "action_type": r.action_type,
                "execution_order": r.execution_order,
                "is_active": r.is_active
            })

    return {
        "title": form.title,
        "description": form.description,
        "slug": form.slug,
        "share_token": form.share_token,
        "published_version": {
            "version_number": form.published_version.version_number,
            "fields": formatted_fields,
            "rules": formatted_rules
        }
    }
