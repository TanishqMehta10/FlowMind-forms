from fastapi import APIRouter, HTTPException
from typing import List, Optional
try:
    from backend.models import UserModel, UserCreateRequest, UserUpdateRequest, UserStatusPatch
    from backend.database import db_get_user_by_id, db_create_user
except ImportError:
    from models import UserModel, UserCreateRequest, UserUpdateRequest, UserStatusPatch
    from database import db_get_user_by_id, db_create_user

router = APIRouter(prefix="/users", tags=["Users"])

mock_users_db = [
    {"id": "u1", "email": "admin@flowmind.ai", "full_name": "Tanishq Mehta", "role": "admin", "status": "active"},
    {"id": "u2", "email": "team@flowmind.ai", "full_name": "FlowMind Team", "role": "editor", "status": "active"},
]

@router.get("", response_model=List[UserModel])
def list_users():
    return mock_users_db

@router.get("/{user_id}", response_model=UserModel)
def get_user(user_id: str):
    for u in mock_users_db:
        if u["id"] == user_id:
            return u
    return {
        "id": user_id,
        "email": f"user_{user_id[:4]}@flowmind.ai",
        "full_name": "Workspace Member",
        "role": "user",
        "status": "active"
    }

@router.post("", response_model=UserModel)
def create_user(req: UserCreateRequest):
    new_u = {
        "id": f"u_{len(mock_users_db)+1}",
        "email": req.email,
        "full_name": req.full_name or req.email.split("@")[0].title(),
        "role": req.role or "user",
        "status": "active"
    }
    mock_users_db.append(new_u)
    return new_u

@router.put("/{user_id}", response_model=UserModel)
def update_user(user_id: str, req: UserUpdateRequest):
    for u in mock_users_db:
        if u["id"] == user_id:
            if req.full_name is not None:
                u["full_name"] = req.full_name
            if req.role is not None:
                u["role"] = req.role
            if req.avatar_url is not None:
                u["avatar_url"] = req.avatar_url
            return u
    return {
        "id": user_id,
        "email": "updated@flowmind.ai",
        "full_name": req.full_name or "Updated User",
        "role": req.role or "user",
        "status": "active"
    }

@router.delete("/{user_id}")
def delete_user(user_id: str):
    global mock_users_db
    mock_users_db = [u for u in mock_users_db if u["id"] != user_id]
    return {"message": f"User {user_id} deleted successfully"}

@router.patch("/{user_id}/status")
def patch_user_status(user_id: str, patch: UserStatusPatch):
    for u in mock_users_db:
        if u["id"] == user_id:
            u["status"] = patch.status
            return u
    return {"id": user_id, "status": patch.status}
