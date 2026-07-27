import secrets
from datetime import datetime
from sqlalchemy import or_, func
from sqlalchemy.orm import Session

from app.models.form import Form
from app.models.user import User
from app.schemas.form import FormCreate
from app.exceptions.custom_exceptions import AppException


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
        current_version=1,
        share_token=secrets.token_urlsafe(16)
    )

    db.add(db_form)
    db.commit()
    db.refresh(db_form)

    return db_form


def get_all_forms(
    db: Session,
    page: int = 1,
    limit: int = 10,
    search: str | None = None,
    status: str | None = None,
    sort: str | None = None,
    from_date: datetime | None = None,
    to_date: datetime | None = None,
    include_archived: bool = False
):
    query = db.query(Form)

    # Apply search filter
    if search:
        query = query.filter(
            or_(
                Form.title.ilike(f"%{search}%"),
                Form.description.ilike(f"%{search}%")
            )
        )

    # Apply status filter
    if status == "archived":
        query = query.filter(Form.is_archived == True)
    elif status == "published":
        query = query.filter(Form.is_public == True, Form.is_archived == False)
    elif status == "draft":
        query = query.filter(Form.is_public == False, Form.is_archived == False)
    elif status == "all":
        # Keep everything
        pass
    else:
        # Default behavior: exclude archived
        if not include_archived:
            query = query.filter(Form.is_archived == False)

    # Apply date filters
    if from_date:
        query = query.filter(Form.created_at >= from_date)
    if to_date:
        query = query.filter(Form.created_at <= to_date)

    # Apply sort filter
    if sort:
        col, order = sort.split("_") if "_" in sort else (sort, "asc")
        attr = getattr(Form, col, None)
        if attr:
            query = query.order_by(attr.desc() if order == "desc" else attr.asc())
    else:
        query = query.order_by(Form.created_at.desc())

    # Pagination
    total = query.count()
    offset = (page - 1) * limit
    items = query.offset(offset).limit(limit).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit
    }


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

    if db_form.is_archived:
        raise AppException("Archived forms cannot be edited", status_code=400)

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


def archive_form(db: Session, form_id: int) -> Form:
    db_form = db.query(Form).filter(Form.id == form_id).first()
    if not db_form:
        raise AppException("Form not found", status_code=404)
    db_form.is_archived = True
    db.commit()
    db.refresh(db_form)
    return db_form


def restore_form(db: Session, form_id: int) -> Form:
    db_form = db.query(Form).filter(Form.id == form_id).first()
    if not db_form:
        raise AppException("Form not found", status_code=404)
    db_form.is_archived = False
    db.commit()
    db.refresh(db_form)
    return db_form