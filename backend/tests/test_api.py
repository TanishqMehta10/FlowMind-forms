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
def auth_token():
    email = f"test_{uuid.uuid4().hex[:8]}@example.com"
    res = client.post("/api/auth/signup", json={
        "email": email,
        "password": "Password123!",
        "full_name": "Pytest User"
    })
    assert res.status_code == 200
    return res.json()["access_token"]

@pytest.fixture(scope="module")
def auth_headers(auth_token):
    return {"Authorization": f"Bearer {auth_token}"}

def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"

def test_create_form(auth_headers):
    response = client.post("/api/forms", headers=auth_headers, json={
        "title": "Pytest Form",
        "description": "Test description",
        "category": "Test",
        "emoji": "t",
        "color": "emerald"
    })
    assert response.status_code == 200
    data = response.json()
    assert "id" in data
    assert data["title"] == "Pytest Form"

def test_get_forms(auth_headers):
    response = client.get("/api/forms", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)

def test_workflow_execute(auth_headers):
    response = client.post("/api/workflow/execute", headers=auth_headers, json={
        "form_id": "test_id",
        "form_title": "Test Workflow",
        "nodes": [
            {"id": "n1", "type": "trigger", "label": "Trigger", "position": {"x": 0, "y": 0}}
        ],
        "edges": [],
        "submission_data": {}
    })
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "completed"
    assert "n1" in data["executed_nodes"]
