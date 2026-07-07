from sqlalchemy.orm import Session

from app.models.field import Field
from app.models.form_version import FormVersion
from app.schemas.field import FieldCreate


def create_field(
    db: Session,
    form_version_id: int,
    field: FieldCreate
):
    # Check whether the form version exists
    form_version = (
        db.query(FormVersion)
        .filter(FormVersion.id == form_version_id)
        .first()
    )

    if not form_version:
        return None

    db_field = Field(
        form_version_id=form_version_id,
        label=field.label,
        field_key=field.field_key,
        field_type=field.field_type,
        placeholder=field.placeholder,
        default_value=field.default_value,
        is_required=field.is_required,
        sort_order=field.sort_order,
    )

    db.add(db_field)
    db.commit()
    db.refresh(db_field)

    return db_field


def get_fields(
    db: Session,
    form_version_id: int
):
    return (
        db.query(Field)
        .filter(Field.form_version_id == form_version_id)
        .order_by(Field.sort_order)
        .all()
    )


def get_field(
    db: Session,
    field_id: int
):
    return (
        db.query(Field)
        .filter(Field.id == field_id)
        .first()
    )


def update_field(
    db: Session,
    field_id: int,
    field: FieldCreate
):
    db_field = (
        db.query(Field)
        .filter(Field.id == field_id)
        .first()
    )

    if not db_field:
        return None

    db_field.label = field.label
    db_field.field_key = field.field_key
    db_field.field_type = field.field_type
    db_field.placeholder = field.placeholder
    db_field.default_value = field.default_value
    db_field.is_required = field.is_required
    db_field.sort_order = field.sort_order

    db.commit()
    db.refresh(db_field)

    return db_field


def delete_field(
    db: Session,
    field_id: int
):
    db_field = (
        db.query(Field)
        .filter(Field.id == field_id)
        .first()
    )

    if not db_field:
        return False

    db.delete(db_field)
    db.commit()

    return True