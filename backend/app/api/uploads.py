from fastapi import APIRouter, Depends, File, UploadFile, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_optional_user, get_current_user
from app.models.user import User
from app.schemas.upload import UploadResponse
from app.services.upload_service import save_upload, get_upload_metadata, delete_upload

router = APIRouter(
    prefix="/uploads",
    tags=["Uploads"]
)


@router.post("", response_model=UploadResponse)
def upload_file(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_user)
):
    user_id = current_user.id if current_user else None
    return save_upload(db, file, user_id)


@router.get("/{upload_id}")
def download_file(
    upload_id: int,
    db: Session = Depends(get_db)
):
    upload = get_upload_metadata(db, upload_id)
    return FileResponse(
        path=upload.storage_path,
        media_type=upload.mime_type,
        filename=upload.original_filename
    )


@router.delete("/{upload_id}")
def remove_upload(
    upload_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Only authenticated users can delete files
    # Check if delete is successful
    success = delete_upload(db, upload_id, current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Upload not found")
    return {"message": "Upload deleted successfully"}
