import os
import secrets
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.db.database import get_db, SessionLocal
from app.models.user import User
from app.models.form import Form
from app.models.form_version import FormVersion
from app.models.field import Field
from app.models.form_submission import FormSubmission
from app.models.workflow import WorkflowDefinition, WorkflowStep, WorkflowInstance, WorkflowTask, WorkflowAuditLog
from app.models.upload import Upload
from app.models.notification import Notification

client = TestClient(app)

@pytest.fixture(scope="module")
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture(scope="module")
def auth_headers(db: Session):
    # Ensure a test user exists
    user = db.query(User).filter(User.email == "test_architect@example.com").first()
    if not user:
        from app.core.security import hash_password
        user = User(
            email="test_architect@example.com",
            first_name="Test",
            last_name="Architect",
            password=hash_password("ArchitectPassword@123"),
            role="admin",
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    # Log in to get token
    response = client.post("/auth/login", json={
        "email": "test_architect@example.com",
        "password": "ArchitectPassword@123"
    })
    assert response.status_code == 200
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_form_archive_and_restore(db: Session, auth_headers):
    # 1. Create a form
    create_res = client.post("/forms/", json={
        "title": "Test Archive Form",
        "description": "Form for testing archiving"
    }, headers=auth_headers)
    assert create_res.status_code == 200
    form_id = create_res.json()["id"]
    
    # 2. Archive form
    archive_res = client.post(f"/forms/{form_id}/archive", headers=auth_headers)
    assert archive_res.status_code == 200
    assert archive_res.json()["is_archived"] is True
    
    # 3. Verify editing blocks
    edit_res = client.put(f"/forms/{form_id}", json={
        "title": "Updated Title",
        "description": "Attempt to edit archived"
    }, headers=auth_headers)
    assert edit_res.status_code == 400
    assert "Archived forms cannot be edited" in edit_res.json()["message"]
    
    # 4. Verify version creation blocks
    ver_res = client.post(f"/form-versions/{form_id}", json={
        "version_number": 2
    }, headers=auth_headers)
    assert ver_res.status_code == 400
    assert "Archived forms cannot be edited" in ver_res.json()["message"]
    
    # 5. Restore form
    restore_res = client.post(f"/forms/{form_id}/restore", headers=auth_headers)
    assert restore_res.status_code == 200
    assert restore_res.json()["is_archived"] is False
    
    # 6. Verify editing works again
    edit_res2 = client.put(f"/forms/{form_id}", json={
        "title": "Restored Title",
        "description": "Edits should work now"
    }, headers=auth_headers)
    assert edit_res2.status_code == 200


def test_upload_service_validations(db: Session, auth_headers):
    # Test file upload validations
    # 1. Reject invalid MIME type
    bad_file = ("test.exe", b"executable bytes", "application/x-msdownload")
    upload_res = client.post("/uploads", files={"file": bad_file})
    assert upload_res.status_code == 400
    assert "File type not allowed" in upload_res.json()["message"]

    # 2. Upload valid file
    valid_file = ("report.pdf", b"%PDF-1.4 test document content", "application/pdf")
    upload_res2 = client.post("/uploads", files={"file": valid_file})
    assert upload_res2.status_code == 200
    upload_id = upload_res2.json()["id"]

    # 3. Reject duplicate filename
    upload_res3 = client.post("/uploads", files={"file": valid_file})
    assert upload_res3.status_code == 400
    assert "has already been uploaded" in upload_res3.json()["message"]

    # 4. Retrieve/download file
    download_res = client.get(f"/uploads/{upload_id}")
    assert download_res.status_code == 200
    assert download_res.content == b"%PDF-1.4 test document content"

    # 5. Delete file
    delete_res = client.delete(f"/uploads/{upload_id}", headers=auth_headers)
    assert delete_res.status_code == 200


def test_analytics_endpoints(auth_headers):
    # Test analytics dashboard
    res = client.get("/analytics/dashboard", headers=auth_headers)
    assert res.status_code == 200
    data = res.json()
    assert "total_forms" in data
    assert "published_forms" in data
    assert "archived_forms" in data
    assert "total_submissions" in data
    assert "completion_rate" in data

    # Test trends
    trend_res = client.get("/analytics/trend", headers=auth_headers)
    assert trend_res.status_code == 200


def test_export_endpoints(auth_headers):
    # Test CSV, Excel, PDF exports
    for fmt in ["csv", "excel", "pdf"]:
        res = client.get(f"/export/forms?format={fmt}", headers=auth_headers)
        assert res.status_code == 200
        assert res.content is not None
        
        res2 = client.get(f"/export/submissions?format={fmt}", headers=auth_headers)
        assert res2.status_code == 200
        
        res3 = client.get(f"/export/workflows?format={fmt}", headers=auth_headers)
        assert res3.status_code == 200


def test_response_aliases(db: Session, auth_headers):
    # Test responses listing
    res = client.get("/responses", headers=auth_headers)
    assert res.status_code == 200
    assert "items" in res.json()


def test_public_form_token_support(db: Session, auth_headers):
    # 1. Create a form and publish it
    create_res = client.post("/forms/", json={
        "title": "Public Token Form",
        "description": "Testing secure tokens"
    }, headers=auth_headers)
    assert create_res.status_code == 200
    form_id = create_res.json()["id"]
    share_token = create_res.json()["share_token"]
    assert share_token is not None

    # 2. Add version 1
    client.post(f"/form-versions/{form_id}", json={"version_number": 1}, headers=auth_headers)
    versions_res = client.get(f"/form-versions/{form_id}", headers=auth_headers)
    version_id = versions_res.json()[0]["id"]

    # 3. Add a field to version 1
    field_key = f"name_{secrets.token_hex(4)}"
    client.post(f"/form-versions/{version_id}/fields", json={
        "label": "Name",
        "field_key": field_key,
        "field_type": "text",
        "is_required": True,
        "sort_order": 1
    }, headers=auth_headers)

    # 3.5. Create Workflow and Step
    wf_res = client.post(f"/forms/{form_id}/workflows", json={
        "name": "Test Workflow",
        "description": "Test"
    }, headers=auth_headers)
    assert wf_res.status_code == 201
    workflow_id = wf_res.json()["id"]

    step_res = client.post(f"/workflows/{workflow_id}/steps", json={
        "name": "Approval",
        "step_type": "approval",
        "step_order": 1,
        "assignee_type": "role",
        "assigned_role": "admin"
    }, headers=auth_headers)
    assert step_res.status_code == 201

    # 4. Publish form
    publish_res = client.post(f"/forms/{form_id}/publish", json={"version_id": version_id}, headers=auth_headers)
    assert publish_res.status_code == 200

    # 5. Fetch public form via share token
    public_res = client.get(f"/public/forms/{share_token}")
    assert public_res.status_code == 200
    assert public_res.json()["title"] == "Public Token Form"

    # 6. Submit via share token
    submit_res = client.post(f"/public/forms/{share_token}/submit", json={
        "answers": {field_key: "Anonymous User"}
    })
    assert submit_res.status_code == 200
    submission_id = submit_res.json()["id"]

    # 7. Verify submission exists
    sub_detail = client.get(f"/submissions/{submission_id}", headers=auth_headers)
    assert sub_detail.status_code == 200
    assert sub_detail.json()["status"] == "in_progress"


def test_audit_logs(auth_headers):
    # Test global logs
    res = client.get("/audit-logs", headers=auth_headers)
    assert res.status_code == 200
    assert "items" in res.json()


def test_notifications(db: Session, auth_headers):
    # 1. Create a notification
    user = db.query(User).filter(User.email == "test_architect@example.com").first()
    notif = Notification(
        user_id=user.id,
        title="Test Notification",
        message="This is a test notification message",
        is_read=False
    )
    db.add(notif)
    db.commit()

    # 2. Get user notifications
    res = client.get("/notifications", headers=auth_headers)
    assert res.status_code == 200
    assert len(res.json()["items"]) >= 1
    # 3. Mark read
    read_res = client.post("/notifications/read", json={"notification_ids": [notif.id]}, headers=auth_headers)
    assert read_res.status_code == 200

    # 4. Verify is_read is True
    db.refresh(notif)
    assert notif.is_read is True


def test_field_options_endpoints(db: Session, auth_headers):
    # 1. Create form, version, and a field
    form_res = client.post("/forms/", json={
        "title": "Test Options Form",
        "description": "Form for testing options"
    }, headers=auth_headers)
    assert form_res.status_code == 200
    form_id = form_res.json()["id"]

    version_res = client.post(f"/form-versions/{form_id}", json={
        "version_number": 1
    }, headers=auth_headers)
    assert version_res.status_code == 200
    version_id = version_res.json()["id"]

    import secrets
    suffix = secrets.token_hex(4)
    field_res = client.post(f"/form-versions/{version_id}/fields", json={
        "label": "Leave Type",
        "field_key": f"leave_type_{suffix}",
        "field_type": "select",
        "is_required": True,
        "placeholder": "",
        "default_value": "",
        "help_text": ""
    }, headers=auth_headers)
    assert field_res.status_code == 200
    field_id = field_res.json()["id"]

    # 2. Add choice option using the correct label and value payload
    option_res = client.post(f"/fields/{field_id}/options", json={
        "label": "Annual Leave",
        "value": "annual_leave",
        "sort_order": 1
    }, headers=auth_headers)
    assert option_res.status_code == 200
    opt_data = option_res.json()
    assert opt_data["label"] == "Annual Leave"
    assert opt_data["value"] == "annual_leave"
    opt_id = opt_data["id"]

    # 3. Read choice options
    get_res = client.get(f"/fields/{field_id}/options", headers=auth_headers)
    assert get_res.status_code == 200
    opts = get_res.json()
    assert len(opts) == 1
    assert opts[0]["label"] == "Annual Leave"

    # 4. Update choice option
    put_res = client.put(f"/field-options/{opt_id}", json={
        "label": "Casual Leave",
        "value": "casual_leave",
        "sort_order": 1
    }, headers=auth_headers)
    assert put_res.status_code == 200
    assert put_res.json()["label"] == "Casual Leave"

    # 5. Delete choice option
    del_res = client.delete(f"/field-options/{opt_id}", headers=auth_headers)
    assert del_res.status_code == 200
    assert "deleted successfully" in del_res.json()["message"]
