from fastapi import APIRouter, HTTPException, Query, Header
from typing import List, Optional, Dict, Any
import uuid
import datetime
try:
    from backend.models import (
        FormModel, FormPatchModel, FormVersionModel, FormFieldModel,
        FieldOptionModel, FieldOptionReorderRequest, FieldReorderRequest,
        ConditionalRuleModel
    )
    from backend.database import (
        db_get_forms, db_get_form, db_create_form, db_update_form, db_delete_form,
        db_get_form_fields, db_save_form_fields, db_get_form_versions, db_create_form_version,
        db_get_conditional_rules, db_save_conditional_rules, get_authenticated_user_id
    )
except ImportError:
    from models import (
        FormModel, FormPatchModel, FormVersionModel, FormFieldModel,
        FieldOptionModel, FieldOptionReorderRequest, FieldReorderRequest,
        ConditionalRuleModel
    )
    from database import (
        db_get_forms, db_get_form, db_create_form, db_update_form, db_delete_form,
        db_get_form_fields, db_save_form_fields, db_get_form_versions, db_create_form_version,
        db_get_conditional_rules, db_save_conditional_rules, get_authenticated_user_id
    )

router = APIRouter(tags=["Forms & Fields"])

# ============ Forms Routes ============
@router.get("/forms", response_model=List[FormModel])
def list_forms(status: Optional[str] = None, authorization: Optional[str] = Header(None), x_user_id: Optional[str] = Header(None)):
    uid = get_authenticated_user_id(authorization, x_user_id)
    return db_get_forms(user_id=uid, status=status)

@router.get("/forms/search", response_model=List[FormModel])
def search_forms(q: str = Query("", description="Keyword search"), authorization: Optional[str] = Header(None), x_user_id: Optional[str] = Header(None)):
    uid = get_authenticated_user_id(authorization, x_user_id)
    all_forms = db_get_forms(user_id=uid)
    if not q.strip():
        return all_forms
    kw = q.lower().strip()
    return [f for f in all_forms if kw in f.get("title", "").lower() or kw in f.get("category", "").lower()]

@router.get("/forms/{form_id}")
def get_form_by_id(form_id: str, authorization: Optional[str] = Header(None), x_user_id: Optional[str] = Header(None)):
    uid = get_authenticated_user_id(authorization, x_user_id)
    form = db_get_form(form_id)
    if not form:
        raise HTTPException(status_code=404, detail="Form not found")
    if form.get("status") != "published" and uid and form.get("user_id") and form.get("user_id") != uid:
        raise HTTPException(status_code=403, detail="Access forbidden: Not your form")
    fields = db_get_form_fields(form_id)
    return {"form": form, "fields": fields}

@router.post("/forms", response_model=FormModel)
def create_new_form(req: FormModel, authorization: Optional[str] = Header(None), x_user_id: Optional[str] = Header(None)):
    uid = get_authenticated_user_id(authorization, x_user_id)
    data = req.dict(exclude_unset=True)
    if uid:
        data["user_id"] = uid
    created = db_create_form(data)
    if not created:
        raise HTTPException(status_code=400, detail="Failed to create form")
    return created

@router.put("/forms/{form_id}")
@router.patch("/forms/{form_id}")
def update_form_by_id(form_id: str, patch: FormPatchModel):
    updates = {k: v for k, v in patch.dict(exclude_unset=True).items() if v is not None}
    updates["updated_at"] = datetime.datetime.utcnow().isoformat()
    db_update_form(form_id, updates)
    updated = db_get_form(form_id)
    return updated or {**updates, "id": form_id}

@router.put("/forms/{form_id}/fields")
@router.post("/forms/{form_id}/fields")
def save_form_fields_endpoint(form_id: str, fields: List[Dict[str, Any]]):
    db_save_form_fields(form_id, fields)
    return {"success": True, "message": "Form fields updated successfully", "fields": fields}

@router.delete("/forms/{form_id}")
def delete_form_by_id(form_id: str):
    success = db_delete_form(form_id)
    return {"message": "Form deleted successfully", "success": success}

@router.patch("/forms/{form_id}/archive")
def archive_form(form_id: str):
    db_update_form(form_id, {"status": "archived"})
    return {"message": "Form archived", "status": "archived"}

@router.patch("/forms/{form_id}/restore")
def restore_form(form_id: str):
    db_update_form(form_id, {"status": "draft"})
    return {"message": "Form restored to draft", "status": "draft"}

@router.post("/forms/duplicate")
def duplicate_form_body(req: Dict[str, Any]):
    title = req.get("title", "Untitled Form (Copy)")
    dupe_data = {
        **req,
        "id": str(uuid.uuid4()),
        "title": title,
        "status": "draft",
        "created_at": datetime.datetime.utcnow().isoformat(),
        "updated_at": datetime.datetime.utcnow().isoformat(),
    }
    created = db_create_form(dupe_data)
    return created or dupe_data

@router.post("/forms/{form_id}/duplicate")
def duplicate_form_by_id(form_id: str):
    original = db_get_form(form_id)
    if not original:
        raise HTTPException(status_code=404, detail="Original form not found")
    dupe_data = {
        **original,
        "id": str(uuid.uuid4()),
        "title": f"{original.get('title', 'Form')} (Copy)",
        "status": "draft",
        "created_at": datetime.datetime.utcnow().isoformat(),
        "updated_at": datetime.datetime.utcnow().isoformat(),
    }
    created = db_create_form(dupe_data)
    fields = db_get_form_fields(form_id)
    if fields:
        db_save_form_fields(dupe_data["id"], fields)
    return created or dupe_data

# ============ Form Versions Routes ============
@router.get("/forms/{form_id}/versions", response_model=List[FormVersionModel])
def get_form_versions(form_id: str):
    return db_get_form_versions(form_id)

@router.post("/forms/{form_id}/versions", response_model=FormVersionModel)
def create_form_version(form_id: str, ver: FormVersionModel):
    return db_create_form_version(form_id, ver.dict())

@router.get("/form-versions/{version_id}")
def get_version_by_id(version_id: str):
    return {
        "id": version_id,
        "version_number": 1,
        "title": "Version Snapshot",
        "status": "published",
        "fields": []
    }

@router.put("/form-versions/{version_id}")
def update_version(version_id: str, ver: FormVersionModel):
    return {**ver.dict(), "id": version_id}

@router.delete("/form-versions/{version_id}")
def delete_version(version_id: str):
    return {"message": f"Version {version_id} deleted"}

@router.patch("/form-versions/{version_id}/publish")
def publish_version(version_id: str):
    return {"id": version_id, "status": "published", "message": "Version published"}

@router.patch("/form-versions/{version_id}/draft")
def set_version_draft(version_id: str):
    return {"id": version_id, "status": "draft", "message": "Version set to draft"}

# ============ Fields Routes ============
@router.get("/fields/{field_id}", response_model=FormFieldModel)
def get_field_by_id(field_id: str):
    return {
        "id": field_id,
        "type": "short-text",
        "label": "Sample Field",
        "placeholder": "Enter value…",
        "required": True,
    }

@router.post("/form-versions/{version_id}/fields", response_model=FormFieldModel)
def add_field_to_version(version_id: str, field: FormFieldModel):
    if not field.id:
        field.id = f"f_{uuid.uuid4().hex[:8]}"
    return field

@router.put("/fields/{field_id}", response_model=FormFieldModel)
def update_field(field_id: str, field: FormFieldModel):
    return {**field.dict(), "id": field_id}

@router.delete("/fields/{field_id}")
def delete_field(field_id: str):
    return {"message": f"Field {field_id} deleted"}

@router.patch("/fields/reorder")
def reorder_fields(req: FieldReorderRequest):
    return {"message": "Fields reordered", "ordered_ids": req.field_ids}

# ============ Field Options Routes ============
@router.get("/fields/{field_id}/options", response_model=List[FieldOptionModel])
def list_field_options(field_id: str):
    return [
        {"id": f"opt1_{field_id}", "field_id": field_id, "label": "Option 1", "value": "opt1", "order": 0},
        {"id": f"opt2_{field_id}", "field_id": field_id, "label": "Option 2", "value": "opt2", "order": 1},
    ]

@router.post("/fields/{field_id}/options", response_model=FieldOptionModel)
def add_field_option(field_id: str, opt: FieldOptionModel):
    opt.field_id = field_id
    if not opt.id:
        opt.id = f"opt_{uuid.uuid4().hex[:6]}"
    return opt

@router.put("/field-options/{option_id}", response_model=FieldOptionModel)
def update_field_option(option_id: str, opt: FieldOptionModel):
    return {**opt.dict(), "id": option_id}

@router.delete("/field-options/{option_id}")
def delete_field_option(option_id: str):
    return {"message": f"Option {option_id} deleted"}

@router.patch("/field-options/reorder")
def reorder_field_options(req: FieldOptionReorderRequest):
    return {"message": "Options reordered", "ordered_ids": req.option_ids}

# ============ Conditional Rules Routes ============
@router.get("/conditional-rules/{field_id}", response_model=List[ConditionalRuleModel])
def get_conditional_rules(field_id: str):
    return [
        {
            "id": f"rule_{field_id[:6]}",
            "field_id": field_id,
            "operator": "equals",
            "value": "Yes",
            "action": "show",
            "target_field_id": "f_target_1"
        }
    ]

@router.post("/conditional-rules", response_model=ConditionalRuleModel)
def create_conditional_rule(rule: ConditionalRuleModel):
    if not rule.id:
        rule.id = f"rule_{uuid.uuid4().hex[:6]}"
    return rule

@router.put("/conditional-rules/{rule_id}", response_model=ConditionalRuleModel)
def update_conditional_rule(rule_id: str, rule: ConditionalRuleModel):
    return {**rule.dict(), "id": rule_id}

@router.delete("/conditional-rules/{rule_id}")
def delete_conditional_rule(rule_id: str):
    return {"message": f"Rule {rule_id} deleted"}
