import pytest
import secrets
from app.main import app
from sqlalchemy.orm import Session
from app.db.database import SessionLocal
from app.models.user import User
from app.models.form import Form
from app.models.form_version import FormVersion
from app.models.field import Field
from app.models.field_option import FieldOption
from app.models.conditional_rule import ConditionalRule
from app.models.form_submission import FormSubmission, SubmissionAnswer
from app.models.workflow import WorkflowDefinition, WorkflowStep, WorkflowInstance, WorkflowTask, WorkflowAuditLog
from app.services.ai_engine.safety.base import SafetyValidationReport
from app.services.ai_engine.execution.engine import ExecutionEngine

@pytest.fixture(scope="function")
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.rollback()
        session.close()

@pytest.fixture(scope="function")
def test_user(db: Session):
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
    return user

def _cleanup_form_cascade(db: Session, form_id: int):
    """Safely cascades deletions to prevent ForeignKeyViolations."""
    # Delete workflow steps
    db.query(WorkflowStep).filter(WorkflowStep.workflow_definition_id.in_(
        db.query(WorkflowDefinition.id).filter(WorkflowDefinition.form_id == form_id)
    )).delete(synchronize_session=False)
    
    # Delete workflows
    db.query(WorkflowDefinition).filter(WorkflowDefinition.form_id == form_id).delete(synchronize_session=False)
    
    # Delete field options
    db.query(FieldOption).filter(FieldOption.field_id.in_(
        db.query(Field.id).filter(Field.form_version_id.in_(
            db.query(FormVersion.id).filter(FormVersion.form_id == form_id)
        ))
    )).delete(synchronize_session=False)
    
    # Delete fields
    db.query(Field).filter(Field.form_version_id.in_(
        db.query(FormVersion.id).filter(FormVersion.form_id == form_id)
    )).delete(synchronize_session=False)
    
    # Delete form versions
    db.query(FormVersion).filter(FormVersion.form_id == form_id).delete(synchronize_session=False)
    
    # Delete form
    db.query(Form).filter(Form.id == form_id).delete(synchronize_session=False)
    db.commit()

def test_execution_success(db: Session, test_user: User):
    """Verify that a valid plan executes successfully, drafting a new version and generating diffs."""
    slug = f"ai-exec-success-{secrets.token_hex(4)}"
    # 1. Setup mock form
    form = Form(title="AI Execution Success Test", slug=slug, status="draft", owner_id=test_user.id)
    db.add(form)
    db.flush()

    v1 = FormVersion(form_id=form.id, version_number=1, is_published=True)
    db.add(v1)
    db.flush()

    qty_key = f"total_count_{secrets.token_hex(4)}"
    f1 = Field(form_version_id=v1.id, label="Total Count", field_key=qty_key, field_type="number", sort_order=1)
    db.add(f1)
    db.flush()

    wf = WorkflowDefinition(form_id=form.id, name="Test Success Flow", version_number=1, is_default=True, is_active=True)
    db.add(wf)
    db.flush()

    step = WorkflowStep(workflow_definition_id=wf.id, step_order=1, name="Initial Approval", step_type="approval", assignee_type="role", assigned_role="manager")
    db.add(step)
    db.flush()
    db.commit()

    # 2. Setup plan
    plan = {
        "plan_id": "plan_success_001",
        "steps": [
            {
                "step_id": "step_1",
                "action": "add_field",
                "target": "fields",
                "payload": {"field_key": "item_value", "label": "Item Value", "field_type": "number"}
            },
            {
                "step_id": "step_2",
                "action": "update_field",
                "target": "fields",
                "payload": {"field_key": qty_key, "label": "Updated Count"}
            }
        ]
    }

    safety_report = SafetyValidationReport(
        overall_status="PASSED",
        risk_level="LOW",
        human_approval_required=False,
        validation_results=[]
    )

    # 3. Execute
    engine = ExecutionEngine(db)
    report = engine.execute(form.id, plan, safety_report)

    assert report["status"] == "SUCCESS"
    assert report["draft_version_id"] is not None
    assert report["rollback_status"] == "NONE"
    assert len(report["executed_steps"]) == 2

    # Check database changes
    new_version = db.query(FormVersion).filter(FormVersion.id == report["draft_version_id"]).first()
    assert new_version.version_number == 2
    assert len(new_version.fields) == 2
    
    # Check that label was updated
    updated_field = next(f for f in new_version.fields if "total_count" in f.field_key)
    assert updated_field.label == "Updated Count"

    # Check workflow clone
    new_wf = db.query(WorkflowDefinition).filter(WorkflowDefinition.form_id == form.id).order_by(WorkflowDefinition.version_number.desc()).first()
    assert new_wf.version_number == 2
    assert len(new_wf.steps) == 1

    # Check generated diff
    diff = report["generated_diff"]
    assert len(diff["added_fields"]) == 1
    assert diff["added_fields"][0]["label"] == "Item Value"
    assert len(diff["updated_fields"]) == 1
    assert diff["updated_fields"][0]["changes"]["label"]["new"] == "Updated Count"

    # Clean up test rows
    _cleanup_form_cascade(db, form.id)

def test_execution_rollback(db: Session, test_user: User):
    """Verify that a failing step rolls back the entire transaction successfully."""
    slug = f"ai-exec-rollback-{secrets.token_hex(4)}"
    # 1. Setup mock form
    form = Form(title="AI Execution Rollback Test", slug=slug, status="draft", owner_id=test_user.id)
    db.add(form)
    db.flush()

    v1 = FormVersion(form_id=form.id, version_number=1, is_published=True)
    db.add(v1)
    db.flush()
    db.commit()

    # 2. Setup plan containing a non-existent update step to force failure
    plan = {
        "plan_id": "plan_rollback_001",
        "steps": [
            {
                "step_id": "step_1",
                "action": "update_field",
                "target": "fields",
                "payload": {"field_key": "non_existent_key", "label": "Invalid update"}
            }
        ]
    }

    safety_report = SafetyValidationReport(
        overall_status="PASSED",
        risk_level="LOW",
        human_approval_required=False,
        validation_results=[]
    )

    # 3. Execute
    engine = ExecutionEngine(db)
    report = engine.execute(form.id, plan, safety_report)

    assert report["status"] == "FAILED"
    assert report["rollback_status"] == "SUCCESS"
    assert report["draft_version_id"] is None

    # Check database: no version 2 exists
    versions = db.query(FormVersion).filter(FormVersion.form_id == form.id).all()
    assert len(versions) == 1
    assert versions[0].version_number == 1

    # Clean up test rows
    _cleanup_form_cascade(db, form.id)

def test_post_validation_failure(db: Session, test_user: User):
    """Verify that post-execution rule violations trigger immediate rollbacks."""
    slug = f"ai-val-fail-{secrets.token_hex(4)}"
    form = Form(title="AI Validation Failure Test", slug=slug, status="draft", owner_id=test_user.id)
    db.add(form)
    db.flush()

    v1 = FormVersion(form_id=form.id, version_number=1, is_published=True)
    db.add(v1)
    db.flush()
    db.commit()

    # Plan adds choice dropdown (select type) but leaves option mapping empty,
    # which violates deterministic validation rules
    plan = {
        "plan_id": "plan_val_fail_001",
        "steps": [
            {
                "step_id": "step_1",
                "action": "add_field",
                "target": "fields",
                "payload": {"field_key": "dept_choice", "label": "Select Department", "field_type": "select", "options": []}
            }
        ]
    }

    safety_report = SafetyValidationReport(
        overall_status="PASSED",
        risk_level="LOW",
        human_approval_required=False,
        validation_results=[]
    )

    engine = ExecutionEngine(db)
    report = engine.execute(form.id, plan, safety_report)

    assert report["status"] == "FAILED"
    assert report["rollback_status"] == "SUCCESS"
    assert "Post-execution constraint validation failed" in report["message"]

    # Clean up test rows
    _cleanup_form_cascade(db, form.id)
