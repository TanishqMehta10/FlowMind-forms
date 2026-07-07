from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.form import FormCreate, FormResponse
from app.services.form_service import (
    create_form,
    get_all_forms,
    get_form_by_id,
    update_form,
    delete_form,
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


@router.get("/", response_model=list[FormResponse])
def read_forms(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_all_forms(db)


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