import pytest
import secrets
from sqlalchemy.orm import Session
from app.db.database import SessionLocal
from app.main import app

from app.models.user import User
from app.models.form import Form
from app.models.form_version import FormVersion
from app.services.ai_engine.schemas.base import FusedRecommendation
from app.services.ai_engine.memory.manager import AIMemoryManager
from app.services.ai_engine.memory.repository import AIMemoryRepository
from app.services.ai_engine.memory.preferences import PreferenceManager
from app.services.ai_engine.memory.rules import matches_naming_convention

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
            full_name="AI Architect",
            hashed_password=hash_password("admin123"),
            role="admin",
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return user

@pytest.fixture(scope="function")
def test_form(db: Session, test_user: User):
    slug = f"memory-test-{secrets.token_hex(4)}"
    form = Form(title="Memory Test Form", slug=slug, status="draft", owner_id=test_user.id)
    db.add(form)
    db.flush()
    
    v1 = FormVersion(form_id=form.id, version_number=1, is_published=True)
    db.add(v1)
    db.flush()
    db.commit()
    return form

def test_preference_persistence(db: Session, test_user: User):
    """Verify getting, setting, and merging user and org preferences."""
    pref_mgr = PreferenceManager(db)
    
    # 1. Verify default org preferences are returned on fallback
    org_prefs = pref_mgr.get_resolved_org_preferences(org_id=1)
    assert org_prefs["naming_convention"] == "snake_case"

    # 2. Update preference and assert merge
    pref_mgr.set_org_preference("naming_convention", "camelCase", org_id=1)
    org_prefs_updated = pref_mgr.get_resolved_org_preferences(org_id=1)
    assert org_prefs_updated["naming_convention"] == "camelCase"

    # 3. User specific preferences
    pref_mgr.set_user_preference(test_user.id, "dismissed_category", "Security")
    user_prefs = pref_mgr.get_resolved_user_preferences(test_user.id)
    assert user_prefs["dismissed_category"] == "Security"

def test_recommendation_history_and_scoring(db: Session, test_form: Form, test_user: User):
    """Verify decision history writes and scorer priority adjustments."""
    memory_mgr = AIMemoryManager(db)
    
    # 1. Record mock decisions (3 accepts on Workflow category)
    for i in range(3):
        memory_mgr.record_recommendation_decision(
            recommendation_id=f"rec_wf_{i}",
            form_id=test_form.id,
            user_id=test_user.id,
            category="Workflow",
            action_type="add_step",
            decision="accepted"
        )
    db.commit()

    # 2. Score recommendation with Workflow category -> should get priority boost
    recs = [
        FusedRecommendation(
            id="rec_new_workflow",
            category="Workflow",
            priority="MEDIUM",
            problem="Add step",
            explanation="Context reasoning",
            suggested_fix="add_step_manager",  # matches snake_case naming style
            auto_fixable=True,
            confidence_score=0.9,
            source="Rules",
            difficulty="EASY",
            risk_level="LOW",
            human_approval_required=False
        )
    ]
    
    ranked = memory_mgr.rank_recommendations(recs, user_id=test_user.id)
    assert len(ranked) == 1
    # Base priority was MEDIUM, boost should elevate it to HIGH or CRITICAL
    assert ranked[0].priority in {"HIGH", "CRITICAL"}

def test_context_retrieval(db: Session, test_user: User):
    """Verify memory context builder collects preferences and stats."""
    memory_mgr = AIMemoryManager(db)
    ctx = memory_mgr.build_context(user_id=test_user.id)
    assert "org_preferences" in ctx
    assert "top_accepted_categories" in ctx
    assert "top_rejected_categories" in ctx

def test_naming_convention_rules():
    """Verify style matches checker checks keys correctly."""
    assert matches_naming_convention("first_name", "snake_case") is True
    assert matches_naming_convention("FirstName", "snake_case") is False
    assert matches_naming_convention("firstName", "camelCase") is True
    assert matches_naming_convention("first_name", "camelCase") is False

def test_memory_failure_isolation(test_form: Form):
    """Verify corrupt/none database contexts do not crash execution workflows."""
    corrupt_db = None
    memory_mgr = AIMemoryManager(corrupt_db)

    # These operations must not raise exceptions
    memory_mgr.record_recommendation_decision("rec_1", test_form.id, 1, "Business", "add_field", "accepted")
    ctx = memory_mgr.build_context(user_id=1)
    assert ctx == {}
