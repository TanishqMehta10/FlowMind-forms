import pytest
import secrets
from datetime import datetime, timedelta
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
from app.models.ai_audit import AIAuditEvent

from app.services.ai_engine.audit.manager import AIAuditManager
from app.services.ai_engine.audit.events import AIAuditEventType
from app.services.ai_engine.audit.repository import AIAuditRepository
from app.services.ai_engine.audit.serializers import AIAuditSerializer
from app.services.ai_engine.audit.schemas import AIAuditEventCreate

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
            first_name="AI",
            last_name="Architect",
            password=hash_password("ArchitectPassword@123"),
            role="admin",
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return user

@pytest.fixture(scope="function")
def test_form(db: Session, test_user: User):
    slug = f"audit-test-{secrets.token_hex(4)}"
    form = Form(title="Audit Test Form", slug=slug, status="draft", owner_id=test_user.id)
    db.add(form)
    db.flush()
    
    v1 = FormVersion(form_id=form.id, version_number=1, is_published=True)
    db.add(v1)
    db.flush()
    db.commit()
    return form

def test_metadata_serialization():
    """Verify that AIAuditSerializer safely handles exceptions, dictionaries, and serialization blocks."""
    # Test valid dict
    valid = {"status": "ok", "nested": 123}
    res = AIAuditSerializer.serialize_metadata(valid)
    assert res == valid

    # Test Exception
    exc = ValueError("Invalid operation payload")
    res_exc = AIAuditSerializer.serialize_metadata(exc)
    assert res_exc["error_class"] == "ValueError"
    assert "Invalid operation payload" in res_exc["error_message"]

    # Test non-serializable elements (will fall back to strings/fallback objects)
    class CustomObj:
        def __str__(self):
            return "Custom"
    
    non_serial = {"obj": CustomObj()}
    res_non = AIAuditSerializer.serialize_metadata(non_serial)
    assert "obj" in res_non
    assert res_non["obj"] == "Custom"

def test_audit_event_creation_and_filtering(db: Session, test_user: User, test_form: Form):
    """Verify that AIAuditManager saves events and AIAuditRepository successfully filters records."""
    audit_mgr = AIAuditManager(db)
    corr_id = f"corr-{secrets.token_hex(4)}"
    
    # 1. Log analysis started
    evt_started = audit_mgr.log_event(
        form_id=test_form.id,
        event_type=AIAuditEventType.ANALYSIS_STARTED,
        event_status="SUCCESS",
        correlation_id=corr_id,
        user_id=test_user.id
    )
    assert evt_started is not None

    # 2. Log analysis completed
    evt_completed = audit_mgr.log_event(
        form_id=test_form.id,
        event_type=AIAuditEventType.ANALYSIS_COMPLETED,
        event_status="SUCCESS",
        correlation_id=corr_id,
        user_id=test_user.id,
        metadata_payload={"score": 85.5}
    )
    assert evt_completed is not None
    db.commit()

    # 3. Retrieve events via repository
    repo = AIAuditRepository(db)
    all_events = repo.get_events(form_id=test_form.id)
    assert len(all_events) == 2
    
    # Filter by event type
    started_events = repo.get_events(form_id=test_form.id, event_type=AIAuditEventType.ANALYSIS_STARTED.value)
    assert len(started_events) == 1
    assert started_events[0].event_id == evt_started

    # Filter by user
    user_events = repo.get_events(user_id=test_user.id)
    assert len(user_events) >= 2

def test_audit_failure_isolation(db: Session, test_user: User, test_form: Form):
    """Verify that if database write fails, the main flow continues and manager returns event ID without exception."""
    # We pass a closed session / invalid session wrapper to AIAuditManager to trigger DB failure
    # and confirm that no exception escapes
    corrupt_db = None  # None session will raise AttributeError when querying/adding
    audit_mgr = AIAuditManager(corrupt_db)
    
    # This call must NOT raise any exceptions, and should still return a valid event ID
    evt_id = audit_mgr.log_event(
        form_id=test_form.id,
        event_type=AIAuditEventType.SAFETY_VALIDATION_STARTED,
        event_status="SUCCESS",
        correlation_id="corr-crash-test",
        user_id=test_user.id
    )
    assert evt_id is not None
    assert evt_id.startswith("evt_")
