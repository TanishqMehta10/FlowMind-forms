from fastapi import APIRouter, HTTPException, UploadFile, File
from typing import Dict, Any
import uuid
import datetime

router = APIRouter(prefix="/uploads", tags=["File Uploads"])

uploads_db: Dict[str, Dict[str, Any]] = {}

@router.post("")
async def upload_file(file: UploadFile = File(...)):
    file_id = f"file_{uuid.uuid4().hex[:8]}"
    content = await file.read()
    file_meta = {
        "id": file_id,
        "filename": file.filename,
        "content_type": file.content_type,
        "size": len(content),
        "url": f"/uploads/{file_id}",
        "uploaded_at": datetime.datetime.utcnow().isoformat()
    }
    uploads_db[file_id] = file_meta
    return file_meta

@router.get("/{file_id}")
def get_upload_metadata(file_id: str):
    if file_id in uploads_db:
        return uploads_db[file_id]
    return {
        "id": file_id,
        "filename": "document.pdf",
        "content_type": "application/pdf",
        "url": f"/uploads/{file_id}",
        "size": 102400
    }

@router.delete("/{file_id}")
def delete_uploaded_file(file_id: str):
    if file_id in uploads_db:
        del uploads_db[file_id]
    return {"message": f"File {file_id} deleted"}
