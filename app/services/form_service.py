from sqlalchemy.orm import Session

from app.models.form import Form
from app.models.user import User
from app.schemas.form import FormCreate


def create_form(
    db: Session,
    form: FormCreate,
    current_user: User
):
    db_form = Form(
        title=form.title,
        description=form.description,
        owner_id=current_user.id,
        status="draft",
        current_version=1
    )

    db.add(db_form)
    db.commit()
    db.refresh(db_form)

    return db_form


def get_all_forms(db: Session):
    return db.query(Form).all()


def get_form_by_id(
    db: Session,
    form_id: int
):
    return db.query(Form).filter(
        Form.id == form_id
    ).first()


def update_form(
    db: Session,
    form_id: int,
    form: FormCreate
):
    db_form = db.query(Form).filter(
        Form.id == form_id
    ).first()

    if not db_form:
        return None

    db_form.title = form.title
    db_form.description = form.description

    db.commit()
    db.refresh(db_form)

    return db_form


def delete_form(
    db: Session,
    form_id: int
):
    db_form = db.query(Form).filter(
        Form.id == form_id
    ).first()

    if not db_form:
        return False

    db.delete(db_form)
    db.commit()

    return True