from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.form_version import (
    FormVersionCreate,
    FormVersionResponse,
)
from app.services.form_version_service import (
    get_form_versions,
    create_form_version,
)

router = APIRouter(
    prefix="/form-versions",
    tags=["Form Versions"]
)


@router.get("/{form_id}", response_model=list[FormVersionResponse])
def read_form_versions(
    form_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_form_versions(db, form_id)


@router.post("/{form_id}", response_model=FormVersionResponse)
def add_form_version(
    form_id: int,
    version: FormVersionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    form_version = create_form_version(db, form_id, version)

    if form_version is None:
        raise HTTPException(
            status_code=404,
            detail="Form not found"
        )

    return form_version