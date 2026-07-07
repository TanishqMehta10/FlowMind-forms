from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.field import FieldCreate, FieldResponse
from app.services.field_service import (
    create_field,
    get_fields,
    get_field,
    update_field,
    delete_field,
)

router = APIRouter(tags=["Fields"])


# -----------------------------------------
# Create Field
# POST /form-versions/{id}/fields
# -----------------------------------------
@router.post(
    "/form-versions/{form_version_id}/fields",
    response_model=FieldResponse
)
def add_field(
    form_version_id: int,
    field: FieldCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_field = create_field(db, form_version_id, field)

    if db_field is None:
        raise HTTPException(
            status_code=404,
            detail="Form Version not found"
        )

    return db_field


# -----------------------------------------
# Get Fields
# GET /form-versions/{id}/fields
# -----------------------------------------
@router.get(
    "/form-versions/{form_version_id}/fields",
    response_model=list[FieldResponse]
)
def read_fields(
    form_version_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_fields(db, form_version_id)


# -----------------------------------------
# Get Single Field
# GET /fields/{id}
# -----------------------------------------
@router.get(
    "/fields/{field_id}",
    response_model=FieldResponse
)
def read_field(
    field_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_field = get_field(db, field_id)

    if db_field is None:
        raise HTTPException(
            status_code=404,
            detail="Field not found"
        )

    return db_field


# -----------------------------------------
# Update Field
# PUT /fields/{id}
# -----------------------------------------
@router.put(
    "/fields/{field_id}",
    response_model=FieldResponse
)
def edit_field(
    field_id: int,
    field: FieldCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_field = update_field(db, field_id, field)

    if db_field is None:
        raise HTTPException(
            status_code=404,
            detail="Field not found"
        )

    return db_field


# -----------------------------------------
# Delete Field
# DELETE /fields/{id}
# -----------------------------------------
@router.delete("/fields/{field_id}")
def remove_field(
    field_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    deleted = delete_field(db, field_id)

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Field not found"
        )

    return {
        "message": "Field deleted successfully"
    }