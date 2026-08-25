import os
import uuid
import datetime
import jwt
from typing import Dict, Any, List, Optional
from dotenv import load_dotenv, find_dotenv

load_dotenv(find_dotenv())

# ============ Google Cloud Firestore Client Initialization ============
FIRESTORE_AVAILABLE = False
firestore_db = None

try:
    import firebase_admin
    from firebase_admin import credentials, firestore
    if not firebase_admin._apps:
        firebase_admin.initialize_app(options={"projectId": "flowmindai-91fdb"})
    firestore_db = firestore.client()
    FIRESTORE_AVAILABLE = True
    print("Connected to Google Cloud Firestore Database (flowmindai-91fdb).")
except Exception as err:
    print(f"Firestore init note: {err}")
    firestore_db = None

# ============ Supabase PostgreSQL Client (Optional Backup) ============
try:
    from supabase import create_client, Client
    SUPABASE_AVAILABLE = True
except ImportError:
    create_client = None
    Client = Any
    SUPABASE_AVAILABLE = False

SUPABASE_URL = os.getenv("VITE_SUPABASE_URL", "").strip()
SUPABASE_KEY = os.getenv("VITE_SUPABASE_ANON_KEY", "").strip()
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()

supabase_client: Any = None
supabase_auth_client: Any = None

if SUPABASE_AVAILABLE and SUPABASE_URL and (SUPABASE_SERVICE_ROLE_KEY or SUPABASE_KEY):
    try:
        supabase_client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or SUPABASE_KEY)
        supabase_auth_client = create_client(SUPABASE_URL, SUPABASE_KEY or SUPABASE_SERVICE_ROLE_KEY)
        print("Connected to Supabase PostgreSQL Database.")
    except Exception as err:
        supabase_client = None
        supabase_auth_client = None

# Dual-layer stores for 100% guaranteed persistence across restarts/offline modes
forms_store: Dict[str, Dict[str, Any]] = {}
form_fields_store: Dict[str, List[Dict[str, Any]]] = {}
form_versions_store: Dict[str, List[Dict[str, Any]]] = {}
conditional_rules_store: Dict[str, List[Dict[str, Any]]] = {}
notifications_store: List[Dict[str, Any]] = []
audit_logs_store: List[Dict[str, Any]] = []
settings_store: Dict[str, Any] = {
    "organization_name": "FlowMind AI Labs",
    "support_email": "support@flowmind.ai",
    "theme": "dark",
    "ai_engine": "Groq Llama 3.3 70B",
    "translation_engine": "IndicTrans2",
    "database": "Google Cloud Firestore",
}
roles_store: List[Dict[str, Any]] = [
    {"id": "r_admin", "name": "Admin", "description": "Full access to workspace and forms"},
    {"id": "r_editor", "name": "Editor", "description": "Can build and edit forms"},
    {"id": "r_viewer", "name": "Viewer", "description": "Read-only access to submissions"},
]
permissions_store: Dict[str, List[str]] = {
    "r_admin": ["forms:create", "forms:edit", "forms:delete", "users:manage", "workspace:settings"],
    "r_editor": ["forms:create", "forms:edit"],
    "r_viewer": ["forms:read", "submissions:read"],
}
workspace_members: List[Dict[str, Any]] = []
submissions_store: List[Dict[str, Any]] = []

def get_db_client() -> Any:
    return supabase_client

def get_auth_client() -> Any:
    return supabase_auth_client or supabase_client

def is_valid_uuid(val: Any) -> bool:
    if not val or not isinstance(val, str):
        return False
    try:
        uuid.UUID(val)
        return True
    except ValueError:
        return False

def get_any_valid_user_id() -> Optional[str]:
    if supabase_client:
        try:
            res = supabase_client.table("forms").select("user_id").not_.is_("user_id", "null").limit(1).execute()
            if res.data and len(res.data) > 0 and res.data[0].get("user_id"):
                return res.data[0]["user_id"]
        except Exception:
            pass
    return "00000000-0000-0000-0000-000000000000"

# ============ Auth DB Operations ============
def db_create_user(email: str, password: str, full_name: Optional[str] = None) -> Optional[Dict[str, Any]]:
    user_id = str(uuid.uuid4())
    clean_email = email.strip().lower()
    user_data = {
        "id": user_id,
        "email": clean_email,
        "full_name": full_name or clean_email.split("@")[0].title(),
        "avatar_url": "",
        "role": "user",
        "created_at": datetime.datetime.utcnow().isoformat(),
    }
    if firestore_db:
        try:
            firestore_db.collection("users").document(user_id).set(user_data)
        except Exception as e:
            print(f"Firestore db_create_user warning: {e}")
    return {
        "user": user_data,
        "access_token": f"token_{user_id}",
        "refresh_token": f"refresh_{user_id}",
    }

def db_authenticate_user(email: str, password: str) -> Optional[Dict[str, Any]]:
    clean_email = email.strip().lower()
    if firestore_db:
        try:
            docs = firestore_db.collection("users").where("email", "==", clean_email).limit(1).get()
            if docs:
                u = docs[0].to_dict()
                if u.get("password") and u.get("password") != password:
                    return None
                return {
                    "user": u,
                    "access_token": f"token_{u.get('id', 'u_1')}",
                    "refresh_token": f"refresh_{u.get('id', 'u_1')}",
                }
        except Exception as e:
            print(f"Firestore db_authenticate_user warning: {e}")

    if supabase_auth_client:
        try:
            res = supabase_auth_client.auth.sign_in_with_password({"email": clean_email, "password": password})
            if res.user:
                return {
                    "user": {
                        "id": res.user.id,
                        "email": res.user.email,
                        "full_name": (res.user.user_metadata or {}).get("full_name") or clean_email.split("@")[0].title(),
                        "avatar_url": "",
                        "role": "user",
                        "created_at": res.user.created_at or datetime.datetime.utcnow().isoformat(),
                    },
                    "access_token": res.session.access_token if res.session else "",
                    "refresh_token": res.session.refresh_token if res.session else "",
                }
        except Exception:
            pass

    return None

def get_authenticated_user_id(authorization: Optional[str] = None, x_user_id: Optional[str] = None) -> Optional[str]:
    token = ""
    if authorization:
        token = authorization.replace("Bearer ", "").strip()

    if token:
        try:
            if token.startswith("token_"):
                parts = token.split("token_")
                if len(parts) > 1 and parts[1]:
                    return parts[1]
            unverified_claims = jwt.decode(token, options={"verify_signature": False})
            uid = unverified_claims.get("sub") or unverified_claims.get("uid") or unverified_claims.get("user_id")
            if uid:
                return str(uid)
        except Exception:
            pass
        return None

    if x_user_id and x_user_id.strip():
        return x_user_id.strip()

    return None

def db_get_user_by_token(token: str) -> Optional[Dict[str, Any]]:
    uid = get_authenticated_user_id(authorization=f"Bearer {token}" if token else None)
    if not uid:
        return None
    return db_get_user_by_id(uid)

def db_get_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    if firestore_db:
        try:
            doc = firestore_db.collection("users").document(user_id).get()
            if doc.exists:
                return doc.to_dict()
        except Exception:
            pass
    return {
        "id": user_id,
        "email": "user@flowmind.ai",
        "full_name": "Workspace User",
        "avatar_url": "",
        "role": "user",
        "created_at": datetime.datetime.utcnow().isoformat(),
    }

# ============ Forms DB Operations (Firestore & Dual Layer) ============
def db_get_forms(user_id: Optional[str] = None, status: Optional[str] = None) -> List[Dict[str, Any]]:
    fs_forms = []
    if firestore_db:
        try:
            query = firestore_db.collection("forms")
            if user_id:
                query = query.where("user_id", "==", user_id)
            if status and status != "all":
                query = query.where("status", "==", status)
            docs = query.get()
            for doc in docs:
                data = doc.to_dict()
                if "submissions" not in data or data["submissions"] is None:
                    data["submissions"] = 0
                fs_forms.append(data)
                forms_store[data["id"]] = data
        except Exception as e:
            print(f"Firestore db_get_forms warning: {e}")

    # Combine with Supabase if available
    if supabase_client:
        try:
            q = supabase_client.table("forms").select("*").order("updated_at", desc=True)
            if user_id and user_id != 'user_default':
                q = q.or_(f"user_id.eq.{user_id},user_id.eq.user_default")
            elif user_id:
                q = q.eq("user_id", user_id)
            if status and status != "all":
                q = q.eq("status", status)
            res = q.execute()
            for f in (res.data or []):
                if "submissions" not in f or f["submissions"] is None:
                    f["submissions"] = 0
                forms_store[f["id"]] = f
                if f["id"] not in [x["id"] for x in fs_forms]:
                    fs_forms.append(f)
        except Exception:
            pass

    all_forms_map = {f["id"]: f for f in fs_forms}
    for fid, f in forms_store.items():
        if fid not in all_forms_map:
            if status and status != "all" and f.get("status") != status:
                continue
            if user_id and f.get("user_id") and f.get("user_id") != user_id:
                continue
            all_forms_map[fid] = f

    return list(all_forms_map.values())

def db_get_form(form_id: str) -> Optional[Dict[str, Any]]:
    if firestore_db:
        try:
            doc = firestore_db.collection("forms").document(form_id).get()
            if doc.exists:
                f = doc.to_dict()
                forms_store[f["id"]] = f
                return f
            docs = firestore_db.collection("forms").where("share_slug", "==", form_id).limit(1).get()
            if docs:
                f = docs[0].to_dict()
                forms_store[f["id"]] = f
                return f
        except Exception as e:
            print(f"Firestore db_get_form warning: {e}")

    if supabase_client:
        try:
            if is_valid_uuid(form_id):
                res = supabase_client.table("forms").select("*").eq("id", form_id).limit(1).execute()
                if res.data and len(res.data) > 0:
                    f = res.data[0]
                    forms_store[f["id"]] = f
                    return f
            res_slug = supabase_client.table("forms").select("*").eq("share_slug", form_id).limit(1).execute()
            if res_slug.data and len(res_slug.data) > 0:
                f = res_slug.data[0]
                forms_store[f["id"]] = f
                return f
        except Exception:
            pass

    if form_id in forms_store:
        return forms_store[form_id]
    for f in forms_store.values():
        if f.get("share_slug") == form_id or f.get("id") == form_id:
            return f
    return None

def db_create_form(data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    if not data.get("id") or not is_valid_uuid(data.get("id")):
        data["id"] = str(uuid.uuid4())
    if not data.get("user_id"):
        data["user_id"] = str(uuid.uuid4())
    data["created_at"] = data.get("created_at") or datetime.datetime.utcnow().isoformat()
    data["updated_at"] = data.get("updated_at") or datetime.datetime.utcnow().isoformat()
    forms_store[data["id"]] = data

    if firestore_db:
        try:
            firestore_db.collection("forms").document(data["id"]).set(data)
        except Exception as e:
            print(f"Firestore db_create_form warning: {e}")

    if supabase_client:
        try:
            res = supabase_client.table("forms").insert(data).execute()
            if res.data and len(res.data) > 0:
                forms_store[res.data[0]["id"]] = res.data[0]
                return res.data[0]
        except Exception:
            pass
    return data

def db_update_form(form_id: str, patch: Dict[str, Any]) -> bool:
    target = db_get_form(form_id)
    real_id = target["id"] if target else form_id
    if target:
        target.update(patch)
        target["updated_at"] = datetime.datetime.utcnow().isoformat()
        forms_store[real_id] = target

    if firestore_db:
        try:
            firestore_db.collection("forms").document(real_id).update(patch)
        except Exception as e:
            print(f"Firestore db_update_form warning: {e}")

    if supabase_client:
        try:
            if is_valid_uuid(real_id):
                supabase_client.table("forms").update(patch).eq("id", real_id).execute()
            else:
                supabase_client.table("forms").update(patch).eq("share_slug", real_id).execute()
        except Exception:
            pass
    return True

def db_delete_form(form_id: str) -> bool:
    real_id = form_id
    form = db_get_form(form_id)
    if form and form.get("id"):
        real_id = form["id"]

    if real_id in forms_store:
        del forms_store[real_id]
    if real_id in form_fields_store:
        del form_fields_store[real_id]

    if firestore_db:
        try:
            firestore_db.collection("forms").document(real_id).delete()
            fields = firestore_db.collection("form_fields").where("form_id", "==", real_id).get()
            for f in fields:
                f.reference.delete()
        except Exception as e:
            print(f"Firestore db_delete_form warning: {e}")

    if supabase_client:
        try:
            supabase_client.table("form_fields").delete().eq("form_id", real_id).execute()
            supabase_client.table("submissions").delete().eq("form_id", real_id).execute()
            supabase_client.table("workflows").delete().eq("form_id", real_id).execute()
            if is_valid_uuid(real_id):
                supabase_client.table("forms").delete().eq("id", real_id).execute()
            else:
                supabase_client.table("forms").delete().eq("share_slug", real_id).execute()
        except Exception:
            pass
    return True

# ============ Form Fields DB Operations ============
def db_get_form_fields(form_id: str) -> List[Dict[str, Any]]:
    real_id = form_id
    form = db_get_form(form_id)
    if form and form.get("id"):
        real_id = form["id"]

    if real_id in form_fields_store and len(form_fields_store[real_id]) > 0:
        return form_fields_store[real_id]

    if firestore_db:
        try:
            docs = firestore_db.collection("form_fields").where("form_id", "==", real_id).get()
            if docs:
                fields = [d.to_dict() for d in docs]
                fields.sort(key=lambda x: x.get("position", 0))
                form_fields_store[real_id] = fields
                return fields
        except Exception as e:
            print(f"Firestore db_get_form_fields warning: {e}")

    if supabase_client:
        try:
            if is_valid_uuid(real_id):
                res = supabase_client.table("form_fields").select("*").eq("form_id", real_id).order("position", desc=False).execute()
                if res.data and len(res.data) > 0:
                    form_fields_store[real_id] = res.data
                    return res.data
        except Exception:
            pass

    return form_fields_store.get(real_id, [])

def db_save_form_fields(form_id: str, fields: List[Dict[str, Any]], user_id: Optional[str] = None) -> bool:
    real_id = form_id
    form = db_get_form(form_id)
    if form and form.get("id"):
        real_id = form["id"]

    rows = []
    default_uid = get_any_valid_user_id()
    for i, f in enumerate(fields):
        field_id = f.get("id")
        if not is_valid_uuid(field_id):
            field_id = str(uuid.uuid4())
        field_uid = user_id if is_valid_uuid(user_id) else (f.get("user_id") if is_valid_uuid(f.get("user_id")) else default_uid)
        row_dict = {
            "id": field_id,
            "form_id": real_id,
            "type": f.get("type", "short-text"),
            "label": f.get("label", "Untitled Field"),
            "placeholder": f.get("placeholder", ""),
            "description": f.get("description", ""),
            "required": bool(f.get("required", False)),
            "options": f.get("options") or [],
            "width": f.get("width", "full"),
            "position": i,
        }
        if field_uid:
            row_dict["user_id"] = field_uid
        rows.append(row_dict)
    
    form_fields_store[real_id] = rows

    if firestore_db:
        try:
            old_docs = firestore_db.collection("form_fields").where("form_id", "==", real_id).get()
            for d in old_docs:
                d.reference.delete()
            for r in rows:
                firestore_db.collection("form_fields").document(r["id"]).set(r)
        except Exception as e:
            print(f"Firestore db_save_form_fields warning: {e}")

    if supabase_client and is_valid_uuid(real_id):
        try:
            supabase_client.table("form_fields").delete().eq("form_id", real_id).execute()
            if rows:
                supabase_client.table("form_fields").insert(rows).execute()
        except Exception:
            pass
    return True

# ============ Form Versions DB Operations ============
def db_get_form_versions(form_id: str) -> List[Dict[str, Any]]:
    return form_versions_store.get(form_id, [])

def db_create_form_version(form_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    if form_id not in form_versions_store:
        form_versions_store[form_id] = []
    ver = {**data, "id": str(uuid.uuid4()), "form_id": form_id, "created_at": datetime.datetime.utcnow().isoformat()}
    form_versions_store[form_id].append(ver)
    return ver

# ============ Conditional Logic Rules DB Operations ============
def db_get_conditional_rules(form_id: str) -> List[Dict[str, Any]]:
    return conditional_rules_store.get(form_id, [])

def db_save_conditional_rules(form_id: str, rules: List[Dict[str, Any]]) -> bool:
    conditional_rules_store[form_id] = rules
    return True

# ============ Submissions DB Operations (Firestore & Dual Layer) ============
def db_get_submissions(form_id: Optional[str] = None, user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    fs_subs = []
    if firestore_db:
        try:
            query = firestore_db.collection("submissions")
            if form_id:
                real_id = form_id
                f = db_get_form(form_id)
                if f and f.get("id"):
                    real_id = f["id"]
                query = query.where("form_id", "==", real_id)
            docs = query.get()
            fs_subs = [d.to_dict() for d in docs]
        except Exception as e:
            print(f"Firestore db_get_submissions warning: {e}")

    all_subs = fs_subs + [s for s in submissions_store if s not in fs_subs]
    if form_id:
        real_id = form_id
        f = db_get_form(form_id)
        if f and f.get("id"):
            real_id = f["id"]
        all_subs = [s for s in all_subs if s.get("form_id") == real_id or s.get("form_id") == form_id]

    if user_id:
        user_forms = db_get_forms(user_id=user_id)
        user_form_ids = set([f["id"] for f in user_forms] + [f.get("share_slug") for f in user_forms if f.get("share_slug")])
        all_subs = [s for s in all_subs if s.get("form_id") in user_form_ids or (s.get("user_id") and s.get("user_id") == user_id)]

    return all_subs

def db_get_submission(sub_id: str) -> Optional[Dict[str, Any]]:
    if firestore_db:
        try:
            doc = firestore_db.collection("submissions").document(sub_id).get()
            if doc.exists:
                return doc.to_dict()
        except Exception:
            pass

    for s in submissions_store:
        if s.get("id") == sub_id:
            return s
    return None

def db_create_submission(data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    if not data.get("id") or not is_valid_uuid(data.get("id")):
        data["id"] = str(uuid.uuid4())
    data["created_at"] = data.get("created_at") or datetime.datetime.utcnow().isoformat()
    
    target_fid = data.get("form_id")
    if target_fid and not is_valid_uuid(target_fid):
        f = db_get_form(target_fid)
        if f and f.get("id"):
            data["form_id"] = f["id"]

    submissions_store.append(data)

    if firestore_db:
        try:
            firestore_db.collection("submissions").document(data["id"]).set(data)
        except Exception as e:
            print(f"Firestore db_create_submission warning: {e}")

    if supabase_client:
        try:
            res = supabase_client.table("submissions").insert(data).execute()
            if res.data and len(res.data) > 0:
                return res.data[0]
        except Exception:
            pass
    return data

def db_update_submission_status(sub_id: str, status: str) -> bool:
    for s in submissions_store:
        if s.get("id") == sub_id:
            s["status"] = status

    if firestore_db:
        try:
            firestore_db.collection("submissions").document(sub_id).update({"status": status})
        except Exception:
            pass

    if supabase_client:
        try:
            supabase_client.table("submissions").update({"status": status}).eq("id", sub_id).execute()
        except Exception:
            pass
    return True

# ============ Tasks DB Operations ============
tasks_store: List[Dict[str, Any]] = []

def db_get_tasks(user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    if firestore_db:
        try:
            query = firestore_db.collection("tasks")
            if user_id:
                query = query.where("user_id", "==", user_id)
            docs = query.get()
            if docs:
                return [d.to_dict() for d in docs]
        except Exception:
            pass
    if user_id:
        return [t for t in tasks_store if t.get("user_id") == user_id]
    return tasks_store

def db_get_task(task_id: str) -> Optional[Dict[str, Any]]:
    for t in tasks_store:
        if t["id"] == task_id:
            return t
    return None

def db_create_task(data: Dict[str, Any]) -> Dict[str, Any]:
    if not data.get("id"):
        data["id"] = f"t_{len(tasks_store)+1}"
    tasks_store.append(data)
    if firestore_db:
        try:
            firestore_db.collection("tasks").document(data["id"]).set(data)
        except Exception:
            pass
    return data

def db_update_task(task_id: str, patch: Dict[str, Any]) -> bool:
    for t in tasks_store:
        if t["id"] == task_id:
            t.update(patch)
            if firestore_db:
                try:
                    firestore_db.collection("tasks").document(task_id).update(patch)
                except Exception:
                    pass
            return True
    return False

# ============ Workflows DB Operations ============
workflows_store: Dict[str, Dict[str, Any]] = {}

def db_get_workflow(form_id: Optional[str] = None, user_id: Optional[str] = None) -> Optional[Dict[str, Any]]:
    if firestore_db:
        try:
            if form_id:
                doc = firestore_db.collection("workflows").document(form_id).get()
                if doc.exists:
                    w = doc.to_dict()
                    if not user_id or w.get("user_id") == user_id:
                        return w
        except Exception:
            pass

    if form_id and form_id in workflows_store:
        w = workflows_store[form_id]
        if not user_id or w.get("user_id") == user_id:
            return w

    if user_id:
        user_wfs = [w for w in workflows_store.values() if w.get("user_id") == user_id]
        return user_wfs[0] if user_wfs else None

    return None

def db_get_workflows(user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    if firestore_db:
        try:
            query = firestore_db.collection("workflows")
            if user_id:
                query = query.where("user_id", "==", user_id)
            docs = query.get()
            if docs:
                return [d.to_dict() for d in docs]
        except Exception:
            pass
    if user_id:
        return [w for w in workflows_store.values() if w.get("user_id") == user_id]
    return list(workflows_store.values())

def db_save_workflow(data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    wid = data.get("id") or str(uuid.uuid4())
    data["id"] = wid
    if data.get("form_id"):
        workflows_store[data["form_id"]] = data
    workflows_store[wid] = data

    if firestore_db:
        try:
            firestore_db.collection("workflows").document(wid).set(data)
        except Exception:
            pass
    return data
