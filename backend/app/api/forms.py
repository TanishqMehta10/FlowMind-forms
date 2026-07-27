from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.form import FormCreate, FormResponse
from app.schemas.common import PaginatedResponse
from app.services.form_service import (
    create_form,
    get_all_forms,
    get_form_by_id,
    update_form,
    delete_form,
    archive_form,
    restore_form,
)

router = APIRouter(
    prefix="/forms",
    tags=["Forms"]
)


@router.post("/", response_model=FormResponse)
def add_form(
    form: FormCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return create_form(db, form, current_user)


@router.get("/", response_model=PaginatedResponse[FormResponse])
def read_forms(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    search: str | None = None,
    status: str | None = None,
    sort: str | None = None,
    from_date: datetime | None = None,
    to_date: datetime | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_all_forms(
        db,
        page=page,
        limit=limit,
        search=search,
        status=status,
        sort=sort,
        from_date=from_date,
        to_date=to_date
    )


@router.get("/archived", response_model=PaginatedResponse[FormResponse])
def read_archived_forms(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    search: str | None = None,
    sort: str | None = None,
    from_date: datetime | None = None,
    to_date: datetime | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_all_forms(
        db,
        page=page,
        limit=limit,
        search=search,
        status="archived",
        sort=sort,
        from_date=from_date,
        to_date=to_date
    )


@router.get("/{form_id}", response_model=FormResponse)
def read_form(
    form_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    form = get_form_by_id(db, form_id)

    if form is None:
        raise HTTPException(
            status_code=404,
            detail="Form not found"
        )

    return form


@router.put("/{form_id}", response_model=FormResponse)
def edit_form(
    form_id: int,
    form: FormCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    updated_form = update_form(db, form_id, form)

    if updated_form is None:
        raise HTTPException(
            status_code=404,
            detail="Form not found"
        )

    return updated_form


@router.delete("/{form_id}")
def remove_form(
    form_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    deleted = delete_form(db, form_id)

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Form not found"
        )

    return {
        "message": "Form deleted successfully"
    }


@router.post("/{form_id}/archive", response_model=FormResponse)
def archive(
    form_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return archive_form(db, form_id)


@router.post("/{form_id}/restore", response_model=FormResponse)
def restore(
    form_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return restore_form(db, form_id)