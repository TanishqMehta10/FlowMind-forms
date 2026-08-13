import os
import sys
import uuid
import pytest
from fastapi.testclient import TestClient

# Add project root to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from backend.main import app

client = TestClient(app)

@pytest.fixture(scope="module")
def user_a_headers():
    email = f"user_a_{uuid.uuid4().hex[:8]}@example.com"
    res = client.post("/api/auth/signup", json={
        "email": email,
        "password": "Password123!",
        "full_name": "User A"
    })
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

@pytest.fixture(scope="module")
def user_b_headers():
    email = f"user_b_{uuid.uuid4().hex[:8]}@example.com"
    res = client.post("/api/auth/signup", json={
        "email": email,
        "password": "Password123!",
        "full_name": "User B"
    })
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"

def test_new_user_data_isolation():
    new_email = f"clean_user_{uuid.uuid4().hex[:8]}@example.com"
    res = client.post("/api/auth/signup", json={
        "email": new_email,
        "password": "Password123!",
        "full_name": "Clean User"
    })
    token = res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Verify new account starts completely empty
    forms_res = client.get("/api/forms", headers=headers)
    assert forms_res.status_code == 200
    assert forms_res.json() == []

    subs_res = client.get("/api/submissions", headers=headers)
    assert subs_res.status_code == 200
    assert subs_res.json() == []

    wfs_res = client.get("/api/workflows", headers=headers)
    assert wfs_res.status_code == 200
    assert wfs_res.json() == []

    tasks_res = client.get("/api/tasks", headers=headers)
    assert tasks_res.status_code == 200
    assert tasks_res.json() == []

    dash_res = client.get("/api/dashboard", headers=headers)
    assert dash_res.status_code == 200
    dash_data = dash_res.json()
    assert dash_data["total_forms"] == 0
    assert dash_data["total_submissions"] == 0
    assert dash_data["pending_tasks"] == 0

def test_cross_user_form_isolation(user_a_headers, user_b_headers):
    # User A creates a draft form
    create_res = client.post("/api/forms", headers=user_a_headers, json={
        "title": "User A Private Form",
        "description": "Secret Form",
        "status": "draft"
    })
    assert create_res.status_code == 200
    form_id = create_res.json()["id"]

    # User A can get it
    get_a = client.get(f"/api/forms/{form_id}", headers=user_a_headers)
    assert get_a.status_code == 200

    # User B receives 403 or 404
    get_b = client.get(f"/api/forms/{form_id}", headers=user_b_headers)
    assert get_b.status_code in [403, 404]

def test_cross_user_workflow_isolation(user_a_headers, user_b_headers):
    # User A creates a workflow
    create_wf = client.post("/api/workflows", headers=user_a_headers, json={
        "name": "User A Workflow",
        "form_id": "f_user_a",
        "nodes": [{"id": "n1", "type": "trigger", "label": "Start"}],
        "edges": []
    })
    assert create_wf.status_code == 200
    wf_id = create_wf.json()["id"]

    # User B cannot access or update User A's workflow
    get_b = client.get(f"/api/workflows/{wf_id}", headers=user_b_headers)
    assert get_b.status_code in [403, 404]

    update_b = client.put(f"/api/workflows/{wf_id}", headers=user_b_headers, json={
        "id": wf_id,
        "name": "Hacked Workflow",
        "nodes": [],
        "edges": []
    })
    assert update_b.status_code in [403, 404]

def test_anonymous_submission_ownership(user_a_headers, user_b_headers):
    # User A creates a published form
    create_res = client.post("/api/forms", headers=user_a_headers, json={
        "title": "Public Feedback Form",
        "status": "published",
        "share_slug": f"slug_{uuid.uuid4().hex[:6]}"
    })
    form_id = create_res.json()["id"]
    slug = create_res.json().get("share_slug") or form_id

    # Public respondent submits anonymously (NO Auth header)
    pub_res = client.post(f"/api/public/forms/{slug}/submit", json={
        "data": {"feedback": "Great app!"},
        "respondent": "Anonymous Public User"
    })
    assert pub_res.status_code == 200
    sub_id = pub_res.json().get("submission_id") or pub_res.json().get("id")

    # Form Owner (User A) can view all submissions for this form
    owner_subs = client.get(f"/api/submissions?form_id={form_id}", headers=user_a_headers)
    assert owner_subs.status_code == 200
    assert len(owner_subs.json()) >= 1

    # User B cannot view User A's submissions
    b_subs = client.get(f"/api/submissions?form_id={form_id}", headers=user_b_headers)
    assert b_subs.status_code == 200
    assert len(b_subs.json()) == 0

def test_qr_generation():
    # Test GET /api/qr/generate
    res_get = client.get("/api/qr/generate?url=https://flowmindforms-fd41c.web.app/#/f/test")
    assert res_get.status_code == 200
    assert res_get.headers["content-type"] == "image/png"
    assert res_get.content.startswith(b"\x89PNG\r\n\x1a\n")

    # Test GET /api/forms/{id}/qr
    res_form_qr = client.get("/api/forms/f_test_123/qr")
    assert res_form_qr.status_code == 200
    assert res_form_qr.headers["content-type"] == "image/png"
    assert res_form_qr.content.startswith(b"\x89PNG\r\n\x1a\n")

def test_ai_form_completeness(user_a_headers):
    prompt = "Create a job application form with full name, email, phone number, date of birth, gender, department, address, resume upload, rating, and acceptance of terms and conditions."
    res = client.post("/api/generate-form", headers=user_a_headers, json={"prompt": prompt})
    assert res.status_code == 200
    data = res.json()
    fields = data.get("fields", [])
    assert len(fields) >= 6
    field_types = [f["type"] for f in fields]
    assert any(t in field_types for t in ["email", "short-text"])
    assert "phone" in field_types
    assert "date" in field_types
    assert "file" in field_types
    assert "checkbox" in field_types
    assert "dropdown" in field_types

def test_workflow_test_matrix(user_a_headers):
    # Test A: Linear Workflow Execution
    linear_res = client.post("/api/workflow/execute", headers=user_a_headers, json={
        "form_id": "f_matrix_1",
        "form_title": "Linear Workflow",
        "nodes": [
            {"id": "n1", "type": "trigger-submission", "label": "Start Trigger", "position": {"x": 0, "y": 0}},
            {"id": "n2", "type": "action-email", "label": "Send Email", "position": {"x": 100, "y": 0}},
            {"id": "n3", "type": "end", "label": "End Step", "position": {"x": 200, "y": 0}}
        ],
        "edges": [
            {"id": "e1", "source": "n1", "target": "n2"},
            {"id": "e2", "source": "n2", "target": "n3"}
        ],
        "submission_data": {"email": "test@example.com"}
    })
    assert linear_res.status_code == 200
    assert linear_res.json()["status"] == "completed"
    assert len(linear_res.json()["executed_nodes"]) == 3

    # Test B: Workflow Validation (Disconnected graph warning)
    val_res = client.post("/api/workflow/validate", headers=user_a_headers, json={
        "form_id": "f_matrix_2",
        "nodes": [
            {"id": "n1", "type": "trigger-submission", "label": "Trigger"},
            {"id": "n2", "type": "action-email", "label": "Isolated Email Node"}
        ],
        "edges": []
    })
    assert val_res.status_code == 200
    val_data = val_res.json()
    assert len(val_data["warnings"]) >= 1

def test_cors_origins():
    res_allowed = client.options(
        "/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        }
    )
    assert res_allowed.status_code == 200
    assert res_allowed.headers.get("access-control-allow-origin") == "http://localhost:5173"
    assert res_allowed.headers.get("access-control-allow-credentials") == "true"

    res_unknown = client.options(
        "/health",
        headers={
            "Origin": "https://unauthorized-malicious-domain.com",
            "Access-Control-Request-Method": "GET",
        }
    )
    assert res_unknown.headers.get("access-control-allow-origin") != "https://unauthorized-malicious-domain.com"
