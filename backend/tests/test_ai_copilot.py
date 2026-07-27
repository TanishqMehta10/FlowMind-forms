import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.db.database import SessionLocal
from app.models.user import User
from app.models.form import Form
from app.models.form_version import FormVersion
from app.models.field import Field
from app.models.workflow import WorkflowDefinition, WorkflowStep
from app.models.ai_copilot import AICopilotBlueprint, AIFormAnalysis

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
    user = db.query(User).filter(User.email == "test_flowmind_ai@example.com").first()
    if not user:
        from app.core.security import hash_password
        user = User(
            email="test_flowmind_ai@example.com",
            first_name="FlowMind",
            last_name="AI",
            password=hash_password("FlowMindPassword@123"),
            role="admin",
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    response = client.post("/auth/login", json={
        "email": "test_flowmind_ai@example.com",
        "password": "FlowMindPassword@123"
    })
    assert response.status_code == 200
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_generate_blueprint(auth_headers):
    # Test generating a blueprint from a prompt
    response = client.post("/ai/copilot/generate-blueprint", json={
        "prompt": "I need an employee leave approval process",
        "input_type": "text"
    }, headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "blueprint_id" in data
    assert "ai_confidence" in data
    assert "blueprint" in data
    assert data["blueprint"]["form_title"] == "Employee Leave Approval Request"


def test_blueprint_security_validations(auth_headers):
    # 1. Reject invalid field type
    response = client.post("/ai/copilot/commit-blueprint", json={
        "blueprint": {
            "form_title": "Bad Form",
            "fields": [
                {"label": "Name", "field_key": "name", "field_type": "invalid_type", "is_required": True}
            ],
            "rules": [],
            "ai_confidence": 90.0
        }
    }, headers=auth_headers)
    assert response.status_code == 400
    assert "Invalid field type" in response.json()["message"]

    # 2. Reject circular rule logic
    response2 = client.post("/ai/copilot/commit-blueprint", json={
        "blueprint": {
            "form_title": "Circular Rules Form",
            "fields": [
                {"label": "Field A", "field_key": "field_a", "field_type": "text", "is_required": True},
                {"label": "Field B", "field_key": "field_b", "field_type": "text", "is_required": True}
            ],
            "rules": [
                {"source_field_key": "field_a", "operator": "equals", "comparison_value": "yes", "action_type": "show", "target_field_key": "field_b"},
                {"source_field_key": "field_b", "operator": "equals", "comparison_value": "yes", "action_type": "show", "target_field_key": "field_a"}
            ],
            "ai_confidence": 90.0
        }
    }, headers=auth_headers)
    assert response2.status_code == 400
    assert "Circular dependencies detected" in response2.json()["message"]


def test_commit_blueprint(db: Session, auth_headers):
    # Test transaction commit of valid blueprint
    response = client.post("/ai/copilot/commit-blueprint", json={
        "blueprint": {
            "form_title": "Commit Flow Test Form",
            "form_description": "Form generated for transaction testing",
            "fields": [
                {"label": "First Name", "field_key": "first_name", "field_type": "text", "is_required": True},
                {"label": "Role Category", "field_key": "role_cat", "field_type": "select", "is_required": True, "options": [{"label": "IT", "value": "it"}]}
            ],
            "rules": [],
            "workflow": {
                "name": "Flow Commit Test Workflow",
                "description": "Approval testing steps",
                "steps": [
                    {"name": "Manager Review", "step_type": "approval", "assigned_to_role": "manager", "sort_order": 1}
                ]
            },
            "ai_confidence": 96.0
        }
    }, headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    form_id = data["form_id"]
    workflow_id = data["workflow_id"]

    # Verify database insertion
    form = db.query(Form).filter(Form.id == form_id).first()
    assert form is not None
    assert form.title == "Commit Flow Test Form"

    wf = db.query(WorkflowDefinition).filter(WorkflowDefinition.id == workflow_id).first()
    assert wf is not None
    assert wf.name == "Flow Commit Test Workflow"

    step = db.query(WorkflowStep).filter(WorkflowStep.workflow_definition_id == workflow_id).first()
    assert step is not None
    assert step.name == "Manager Review"


def test_analyze_and_improve_form(db: Session, auth_headers):
    # 1. Create a quick mock form for analyzer run
    db_form = Form(
        title="Form Analyzer Testing",
        description="Testing scorecard stats",
        owner_id=1,
        status="draft"
    )
    db.add(db_form)
    db.commit()

    db_version = FormVersion(
        form_id=db_form.id,
        version_number=1,
        is_published=False
    )
    db.add(db_version)
    db.commit()

    import secrets
    db_field = Field(
        form_version_id=db_version.id,
        label="E-mail",
        field_key=f"email_analyzer_{secrets.token_hex(4)}",
        field_type="text",
        is_required=True
    )
    db.add(db_field)
    db.commit()

    # 2. Run analysis
    analysis_res = client.post(f"/ai/copilot/analyze-form/{db_form.id}", headers=auth_headers)
    assert analysis_res.status_code == 200
    data = analysis_res.json()
    assert "scores" in data
    assert "recommendations" in data
    assert data["scores"]["overall"] > 0

    # 3. Apply improvement action
    improve_res = client.post(f"/ai/copilot/improve-form/{db_form.id}", json={
        "action": "validation"
    }, headers=auth_headers)
    assert improve_res.status_code == 200
    assert len(improve_res.json()["fields"]) >= 1


def test_ai_dashboard(auth_headers):
    response = client.get("/ai/copilot/dashboard", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "ai_generations" in data
    assert "analyzer_runs" in data
    assert "average_form_quality" in data


def test_form_analyzer_enterprise_recommendations(db: Session, auth_headers):
    # 1. Create a Leave Form template
    db_form = Form(
        title="Annual Leave request form",
        description="Employee request template for vacations",
        owner_id=1,
        status="draft"
    )
    db.add(db_form)
    db.commit()

    db_version = FormVersion(
        form_id=db_form.id,
        version_number=1,
        is_published=False
    )
    db.add(db_version)
    db.commit()

    # 2. Run analysis - should infer Leave Recommendation Provider
    response = client.post(f"/ai/copilot/analyze-form/{db_form.id}", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    
    # Assert new scorecard values exist
    assert "business_completeness" in data["scores"]
    assert "workflow_quality" in data["scores"]
    assert "ux_quality" in data["scores"]
    
    # Verify that business completeness identifies missing fields like Employee ID
    recs = data["recommendations"]
    business_recs = [r for r in recs if r.get("category") == "business"]
    assert len(business_recs) > 0
    
    # Check field_to_add payload is present
    target_rec = None
    for r in business_recs:
        if "Employee ID" in r["problem"]:
            target_rec = r
            break
    assert target_rec is not None
    assert target_rec["field_to_add"] is not None
    assert target_rec["field_to_add"]["label"] == "Employee ID"
    
    # 3. Apply recommendation
    apply_res = client.post(
        f"/ai/copilot/apply-recommendation/{db_form.id}",
        json=target_rec["field_to_add"],
        headers=auth_headers
    )
    assert apply_res.status_code == 200
    assert apply_res.json()["success"] is True
    
    # Verify field was inserted into the database
    inserted_field = db.query(Field).filter(
        Field.form_version_id == db_version.id,
        Field.label == "Employee ID"
    ).first()
    assert inserted_field is not None
    assert inserted_field.is_required is True


def test_ai_copilot_snapshot_and_generic_fixes(db: Session, auth_headers):
    # 1. Create a Leave Form template
    db_form = Form(
        title="Expense Reimbursement Claim",
        description="Employee request template for expenses",
        owner_id=1,
        status="draft"
    )
    db.add(db_form)
    db.commit()

    db_version = FormVersion(
        form_id=db_form.id,
        version_number=1,
        is_published=False
    )
    db.add(db_version)
    db.commit()

    # 2. Get initial snapshot (should have empty fields)
    snap_res = client.get(f"/ai/copilot/form-snapshot/{db_form.id}", headers=auth_headers)
    assert snap_res.status_code == 200
    snapshot = snap_res.json()
    assert len(snapshot["fields"]) == 0

    # 3. Apply a fix to add a field
    apply_res = client.post(
        f"/ai/copilot/apply-fix/{db_form.id}?fix_type=add_field",
        json={"label": "Receipt Attachment", "field_type": "file", "field_key": "receipt_doc", "is_required": True},
        headers=auth_headers
    )
    assert apply_res.status_code == 200
    assert apply_res.json()["success"] is True

    # Check snapshot again (should have 1 field now)
    snap_res2 = client.get(f"/ai/copilot/form-snapshot/{db_form.id}", headers=auth_headers)
    assert snap_res2.status_code == 200
    snapshot2 = snap_res2.json()
    assert len(snapshot2["fields"]) == 1
    assert snapshot2["fields"][0]["label"] == "Receipt Attachment"

    # 4. Restore the initial snapshot (should return to 0 fields)
    restore_res = client.post(
        f"/ai/copilot/restore-snapshot/{db_form.id}",
        json=snapshot,
        headers=auth_headers
    )
    assert restore_res.status_code == 200
    assert restore_res.json()["success"] is True

    # Check snapshot after undo (should be 0 fields again)
    snap_res3 = client.get(f"/ai/copilot/form-snapshot/{db_form.id}", headers=auth_headers)
    assert snap_res3.status_code == 200
    snapshot3 = snap_res3.json()
    assert len(snapshot3["fields"]) == 0
