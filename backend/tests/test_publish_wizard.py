import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.db.database import SessionLocal
from app.models.user import User
from app.models.form import Form
from app.models.form_version import FormVersion
from app.models.field import Field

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

    response = client.post("/auth/login", json={
        "email": "test_architect@example.com",
        "password": "ArchitectPassword@123"
    })
    assert response.status_code == 200
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_publish_validation_engine(db: Session, auth_headers):
    # 1. Create a test form
    form_res = client.post("/forms/", json={
        "title": "Leave and Department Intake Form",
        "description": "Enterprise test intake form"
    }, headers=auth_headers)
    assert form_res.status_code == 200
    form_id = form_res.json()["id"]

    # Create version
    version_res = client.post(f"/form-versions/{form_id}", json={
        "version_number": 1
    }, headers=auth_headers)
    assert version_res.status_code == 200
    version_id = version_res.json()["id"]

    # 2. Add an empty select/dropdown field (Department)
    import secrets
    suffix = secrets.token_hex(4)
    field_res = client.post(f"/form-versions/{version_id}/fields", json={
        "label": "Department",
        "field_key": f"department_{suffix}",
        "field_type": "select",
        "is_required": True,
        "placeholder": "",
        "default_value": "",
        "help_text": ""
    }, headers=auth_headers)
    assert field_res.status_code == 200
    dept_field_id = field_res.json()["id"]

    # 3. Call validate-publish endpoint
    val_res = client.get(f"/ai/copilot/publish-validate/{form_id}", headers=auth_headers)
    assert val_res.status_code == 200
    report = val_res.json()

    assert report["is_ready"] is False
    assert report["readiness_score"] < 100.0
    assert len(report["critical_issues"]) >= 1  # Options missing

    # Verify smart default generator proposed choices for 'Department'
    dept_issue = next(i for i in report["critical_issues"] if "Department" in i["field_label"])
    assert dept_issue["action_data"]["fix_type"] == "add_options"
    assert len(dept_issue["action_data"]["options"]) > 0
    assert dept_issue["action_data"]["options"][0]["label"] == "HR"

    # 4. Apply fix for Department Options
    fix_res = client.post(
        f"/ai/copilot/apply-fix/{form_id}?fix_type=add_options",
        json=dept_issue["action_data"],
        headers=auth_headers
    )
    assert fix_res.status_code == 200

    # 5. Query options check
    get_opts = client.get(f"/fields/{dept_field_id}/options", headers=auth_headers)
    assert get_opts.status_code == 200
    assert len(get_opts.json()) == 5


def test_publish_endpoint_payload_structure(db: Session, auth_headers):
    import secrets
    suffix = secrets.token_hex(4)
    # Create form
    form_res = client.post("/forms/", json={
        "title": f"Payload Contract Form {suffix}",
        "description": "Form for testing output format"
    }, headers=auth_headers)
    assert form_res.status_code == 200
    form_id = form_res.json()["id"]

    # Create version
    version_res = client.post(f"/form-versions/{form_id}", json={
        "version_number": 1
    }, headers=auth_headers)
    assert version_res.status_code == 200
    version_id = version_res.json()["id"]

    # Add a simple text field (since select fields block publish without options)
    client.post(f"/form-versions/{version_id}/fields", json={
        "label": "Name",
        "field_key": f"name_field_{suffix}",
        "field_type": "text",
        "is_required": True,
        "placeholder": "Enter name",
        "default_value": "",
        "help_text": ""
    }, headers=auth_headers)

    # Add Workflow and Step to pass publish validation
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

    # Publish
    pub_res = client.post(f"/forms/{form_id}/publish", json={"version_id": version_id}, headers=auth_headers)
    assert pub_res.status_code == 200
    payload = pub_res.json()

    # Assert contract format
    assert payload["status"] == "published"
    assert "public_slug" in payload
    assert payload["public_slug"] is not None
    assert payload["public_slug"] != ""
    assert "public_url" in payload
    assert payload["public_url"] == f"/public-form/{payload['public_slug']}"
