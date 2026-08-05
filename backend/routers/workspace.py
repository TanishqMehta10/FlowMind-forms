from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
import uuid
try:
    from backend.models import RoleModel, PermissionModel, WorkspaceModel, WorkspaceInviteRequest
    from backend.database import roles_store, permissions_store, workspace_members
except ImportError:
    from models import RoleModel, PermissionModel, WorkspaceModel, WorkspaceInviteRequest
    from database import roles_store, permissions_store, workspace_members

router = APIRouter(tags=["Roles, Permissions & Workspace"])

# ============ Roles Endpoints ============
@router.get("/roles", response_model=List[RoleModel])
def list_roles():
    return roles_store

@router.post("/roles", response_model=RoleModel)
def create_role(role: RoleModel):
    if not role.id:
        role.id = f"r_{uuid.uuid4().hex[:4]}"
    roles_store.append(role.dict())
    return role

@router.put("/roles/{role_id}", response_model=RoleModel)
def update_role(role_id: str, role: RoleModel):
    for r in roles_store:
        if r["id"] == role_id:
            r.update(role.dict())
            return r
    return {**role.dict(), "id": role_id}

@router.delete("/roles/{role_id}")
def delete_role(role_id: str):
    global roles_store
    roles_store = [r for r in roles_store if r["id"] != role_id]
    return {"message": f"Role {role_id} deleted"}

# ============ Permissions Endpoints ============
@router.get("/permissions")
def list_permissions():
    return permissions_store

@router.put("/permissions/{role_id}")
def update_permissions(role_id: str, req: PermissionModel):
    permissions_store[role_id] = req.permissions
    return {"role_id": role_id, "permissions": req.permissions}

# ============ Workspace Endpoints ============
@router.get("/workspace")
def get_workspace():
    return {
        "id": "ws_pro",
        "name": "FlowMind AI Workspace",
        "plan": "Pro",
        "members": workspace_members,
        "created_at": "2026-01-01"
    }

@router.put("/workspace")
def update_workspace(patch: Dict[str, Any]):
    return {
        "id": "ws_pro",
        "name": patch.get("name", "FlowMind AI Workspace"),
        "plan": patch.get("plan", "Pro"),
        "members": workspace_members
    }

@router.post("/workspace/invite")
def invite_workspace_member(req: WorkspaceInviteRequest):
    new_mem = {
        "id": f"m_{uuid.uuid4().hex[:6]}",
        "email": req.email,
        "role": req.role,
        "name": req.email.split("@")[0].title()
    }
    workspace_members.append(new_mem)
    return {"message": f"Invitation sent to {req.email}", "member": new_mem}

@router.delete("/workspace/members/{id}")
def remove_workspace_member(id: str):
    global workspace_members
    workspace_members = [m for m in workspace_members if m["id"] != id]
    return {"message": f"Member {id} removed from workspace"}
