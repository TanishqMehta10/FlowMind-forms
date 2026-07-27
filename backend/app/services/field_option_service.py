from sqlalchemy.orm import Session

from app.models.field import Field
from app.models.field_option import FieldOption
from app.schemas.field_option import FieldOptionCreate, FieldOptionUpdate


def create_option(
    db: Session,
    field_id: int,
    option: FieldOptionCreate
) -> FieldOption | None:
    # Check if the field exists
    field = db.query(Field).filter(Field.id == field_id).first()
    if not field:
        return None

    from app.models.form_version import FormVersion
    from app.models.form import Form
    form_version = db.query(FormVersion).filter(FormVersion.id == field.form_version_id).first()
    if form_version:
        form = db.query(Form).filter(Form.id == form_version.form_id).first()
        if form and form.is_archived:
            from app.exceptions.custom_exceptions import AppException
            raise AppException("Archived forms cannot be edited", status_code=400)

    db_option = FieldOption(
        field_id=field_id,
        label=option.label,
        value=option.value,
        sort_order=option.sort_order,
    )

    db.add(db_option)
    db.commit()
    db.refresh(db_option)

    return db_option


def get_options_by_field(
    db: Session,
    field_id: int
) -> list[FieldOption] | None:
    # Check if the field exists
    field = db.query(Field).filter(Field.id == field_id).first()
    if not field:
        return None

    return (
        db.query(FieldOption)
        .filter(FieldOption.field_id == field_id)
        .order_by(FieldOption.sort_order)
        .all()
    )


def get_option_by_id(
    db: Session,
    option_id: int
) -> FieldOption | None:
    return (
        db.query(FieldOption)
        .filter(FieldOption.id == option_id)
        .first()
    )


def update_option(
    db: Session,
    option_id: int,
    option: FieldOptionUpdate
) -> FieldOption | None:
    db_option = (
        db.query(FieldOption)
        .filter(FieldOption.id == option_id)
        .first()
    )

    if not db_option:
        return None

    from app.models.field import Field
    from app.models.form_version import FormVersion
    from app.models.form import Form
    field = db.query(Field).filter(Field.id == db_option.field_id).first()
    if field:
        form_version = db.query(FormVersion).filter(FormVersion.id == field.form_version_id).first()
        if form_version:
            form = db.query(Form).filter(Form.id == form_version.form_id).first()
            if form and form.is_archived:
                from app.exceptions.custom_exceptions import AppException
                raise AppException("Archived forms cannot be edited", status_code=400)

    # Update only fields that are provided
    if option.label is not None:
        db_option.label = option.label
    if option.value is not None:
        db_option.value = option.value
    if option.sort_order is not None:
        db_option.sort_order = option.sort_order

    db.commit()
    db.refresh(db_option)

    return db_option


def delete_option(
    db: Session,
    option_id: int
) -> bool:
    db_option = (
        db.query(FieldOption)
        .filter(FieldOption.id == option_id)
        .first()
    )

    if not db_option:
        return False

    from app.models.field import Field
    from app.models.form_version import FormVersion
    from app.models.form import Form
    field = db.query(Field).filter(Field.id == db_option.field_id).first()
    if field:
        form_version = db.query(FormVersion).filter(FormVersion.id == field.form_version_id).first()
        if form_version:
            form = db.query(Form).filter(Form.id == form_version.form_id).first()
            if form and form.is_archived:
                from app.exceptions.custom_exceptions import AppException
                raise AppException("Archived forms cannot be edited", status_code=400)

    db.delete(db_option)
    db.commit()

    return True
