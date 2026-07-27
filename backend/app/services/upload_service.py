import os
import uuid
import shutil
from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.models.upload import Upload
from app.exceptions.custom_exceptions import AppException

UPLOAD_DIR = "d:/workflow_automation/backend/uploads"

ALLOWED_MIME_TYPES = {
    # Images
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/svg+xml",
    "image/bmp",
    # Documents
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/csv",
    "text/plain",
}

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


def save_upload(db: Session, file: UploadFile, user_id: int | None = None) -> Upload:
    # 1. Validate MIME type
    if file.content_type not in ALLOWED_MIME_TYPES:
        raise AppException(
            f"File type not allowed: {file.content_type}",
            status_code=400
        )

    # 2. Check file size (FastAPI file size check via read)
    file.file.seek(0, os.SEEK_END)
    file_size = file.file.tell()
    file.file.seek(0)  # Reset pointer

    if file_size > MAX_FILE_SIZE:
        raise AppException(
            "File size exceeds 10MB limit",
            status_code=400
        )

    original_filename = file.filename or "unnamed"

    # 3. Check for duplicate original filenames
    duplicate = db.query(Upload).filter(
        Upload.original_filename == original_filename
    ).first()
    if duplicate:
        raise AppException(
            f"File '{original_filename}' has already been uploaded",
            status_code=400
        )

    # 4. Generate unique storage filename
    ext = os.path.splitext(original_filename)[1]
    unique_filename = f"{uuid.uuid4().hex}{ext}"

    # Ensure upload directory exists
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    storage_path = os.path.join(UPLOAD_DIR, unique_filename)

    # 5. Write to disk
    try:
        with open(storage_path, "wb") as f:
            shutil.copyfileobj(file.file, f)
    except Exception as e:
        raise AppException(
            f"Failed to write file to disk: {str(e)}",
            status_code=500
        )

    # 6. Save metadata to DB
    db_upload = Upload(
        filename=unique_filename,
        original_filename=original_filename,
        mime_type=file.content_type,
        size=file_size,
        storage_path=storage_path,
        uploaded_by=user_id
    )

    try:
        db.add(db_upload)
        db.commit()
        db.refresh(db_upload)
        return db_upload
    except Exception:
        db.rollback()
        # Clean up disk file if DB write fails
        if os.path.exists(storage_path):
            os.remove(storage_path)
        raise


def get_upload_metadata(db: Session, upload_id: int) -> Upload:
    upload = db.query(Upload).filter(Upload.id == upload_id).first()
    if not upload:
        raise AppException("Upload metadata not found", status_code=404)
    return upload


def delete_upload(db: Session, upload_id: int, user_id: int | None = None) -> bool:
    upload = db.query(Upload).filter(Upload.id == upload_id).first()
    if not upload:
        raise AppException("Upload metadata not found", status_code=404)

    # Check authorization if needed (optional: only the uploader or admin can delete)
    # If user_id is provided, check if it matches uploaded_by (ignore check if user_id is None)
    if user_id is not None and upload.uploaded_by is not None and upload.uploaded_by != user_id:
        raise AppException("Not authorized to delete this upload", status_code=403)

    # 1. Delete file from physical storage
    if os.path.exists(upload.storage_path):
        try:
            os.remove(upload.storage_path)
        except Exception as e:
            # We log the error but still proceed to clear metadata to prevent orphans
            print(f"Failed to delete file from disk: {e}")

    # 2. Delete metadata from DB
    try:
        db.delete(upload)
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise
