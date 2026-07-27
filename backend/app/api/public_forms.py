from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.public_forms import PublishRequest, PublicFormResponse
from app.services.form_publish_service import publish_form, unpublish_form, get_public_form

router = APIRouter(
    tags=["Form Publishing"]
)


@router.post("/forms/{form_id}/publish")
def publish(
    form_id: int,
    request: PublishRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Publishes a specific version of a form.
    Validates form config (fields, options, conditional rules) and generates a unique slug.
    Requires JWT authentication.
    """
    db_form = publish_form(db, form_id, request.version_id)
    return {
        "status": db_form.status,
        "public_slug": db_form.slug,
        "public_url": f"/public-form/{db_form.slug}"
    }


@router.post("/forms/{form_id}/unpublish")
def unpublish(
    form_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Unpublishes a form, removing public access.
    Requires JWT authentication.
    """
    return unpublish_form(db, form_id)


@router.get("/public/forms/{slug}", response_model=PublicFormResponse)
def get_public(
    slug: str,
    db: Session = Depends(get_db),
):
    """
    Retrieves the fully configured public form matching the slug.
    Does NOT require authentication.
    """
    return get_public_form(db, slug)
