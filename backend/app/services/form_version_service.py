from sqlalchemy.orm import Session

from app.models.form import Form
from app.models.form_version import FormVersion
from app.schemas.form_version import FormVersionCreate


def get_form_versions(
    db: Session,
    form_id: int
):
    return (
        db.query(FormVersion)
        .filter(FormVersion.form_id == form_id)
        .order_by(FormVersion.version_number.desc())
        .all()
    )


def create_form_version(
    db: Session,
    form_id: int,
    version_data: FormVersionCreate
):
    form = (
        db.query(Form)
        .filter(Form.id == form_id)
        .first()
    )

    if form is None:
        return None

    if form.is_archived:
        from app.exceptions.custom_exceptions import AppException
        raise AppException("Archived forms cannot be edited", status_code=400)

    form_version = FormVersion(
        form_id=form_id,
        version_number=version_data.version_number,
        is_published=False
    )

    db.add(form_version)
    db.commit()
    db.refresh(form_version)

    return form_version