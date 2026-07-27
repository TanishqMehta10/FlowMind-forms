from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.field_option import (
    FieldOptionCreate,
    FieldOptionUpdate,
    FieldOptionResponse,
)
from app.services.field_option_service import (
    create_option,
    get_options_by_field,
    get_option_by_id,
    update_option,
    delete_option,
)

router = APIRouter(tags=["Field Options"])


# -----------------------------------------
# Create Field Option
# POST /fields/{field_id}/options
# -----------------------------------------
@router.post(
    "/fields/{field_id}/options",
    response_model=FieldOptionResponse
)
def add_option(
    field_id: int,
    option: FieldOptionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_option = create_option(db, field_id, option)

    if db_option is None:
        raise HTTPException(
            status_code=404,
            detail="Field not found"
        )

    return db_option


# -----------------------------------------
# Get Field Options
# GET /fields/{field_id}/options
# -----------------------------------------
@router.get(
    "/fields/{field_id}/options",
    response_model=list[FieldOptionResponse]
)
def read_options(
    field_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_options = get_options_by_field(db, field_id)

    if db_options is None:
        raise HTTPException(
            status_code=404,
            detail="Field not found"
        )

    return db_options


# -----------------------------------------
# Get Single Field Option
# GET /field-options/{option_id}
# -----------------------------------------
@router.get(
    "/field-options/{option_id}",
    response_model=FieldOptionResponse
)
def read_option(
    option_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_option = get_option_by_id(db, option_id)

    if db_option is None:
        raise HTTPException(
            status_code=404,
            detail="Field Option not found"
        )

    return db_option


# -----------------------------------------
# Update Field Option
# PUT /field-options/{option_id}
# -----------------------------------------
@router.put(
    "/field-options/{option_id}",
    response_model=FieldOptionResponse
)
def edit_option(
    option_id: int,
    option: FieldOptionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_option = update_option(db, option_id, option)

    if db_option is None:
        raise HTTPException(
            status_code=404,
            detail="Field Option not found"
        )

    return db_option


# -----------------------------------------
# Delete Field Option
# DELETE /field-options/{option_id}
# -----------------------------------------
@router.delete("/field-options/{option_id}")
def remove_option(
    option_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    deleted = delete_option(db, option_id)

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Field Option not found"
        )

    return {
        "message": "Field option deleted successfully"
    }
