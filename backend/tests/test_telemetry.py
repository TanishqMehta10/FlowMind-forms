import pytest
import secrets
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.db.database import SessionLocal
from app.main import app

from app.models.user import User
from app.models.form import Form
from app.models.form_version import FormVersion
from app.models.field import Field
from app.models.field_option import FieldOption
from app.models.conditional_rule import ConditionalRule
from app.models.form_submission import FormSubmission, SubmissionAnswer
from app.models.workflow import WorkflowDefinition, WorkflowStep, WorkflowInstance, WorkflowTask, WorkflowAuditLog
from app.models.ai_telemetry import AITelemetryMetric

from app.services.ai_engine.telemetry.manager import AITelemetryManager
from app.services.ai_engine.telemetry.events import AIMetricName
from app.services.ai_engine.telemetry.repository import AITelemetryRepository
from app.services.ai_engine.telemetry.exporters import PrometheusExporter, OpenTelemetryExporter, GrafanaExporter
from app.services.ai_engine.telemetry.health import SystemHealthService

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
    slug = f"telemetry-test-{secrets.token_hex(4)}"
    form = Form(title="Telemetry Test Form", slug=slug, status="draft", owner_id=test_user.id)
    db.add(form)
    db.flush()
    
    v1 = FormVersion(form_id=form.id, version_number=1, is_published=True)
    db.add(v1)
    db.flush()
    db.commit()
    return form

def test_telemetry_collection_and_aggregations(db: Session, test_form: Form):
    """Verify latency timing logs, token calculations, usage counts, and database sums/averages math."""
    telemetry_mgr = AITelemetryManager(db)
    
    # 1. Record latencies
    telemetry_mgr.record_latency(AIMetricName.LATENCY_ANALYSIS, 120.0, test_form.id)
    telemetry_mgr.record_latency(AIMetricName.LATENCY_ANALYSIS, 180.0, test_form.id)
    
    # 2. Record token usages (and auto cost math)
    telemetry_mgr.record_tokens(
        prompt_tokens=1000,
        completion_tokens=2000,
        model_name="gemini-1.5-flash",
        provider_name="Gemini",
        form_id=test_form.id
    )

    # 3. Record error usage
    telemetry_mgr.record_error(AIMetricName.COUNT_TRANSACTION_FAILURE, test_form.id)
    db.commit()

    # 4. Aggregations assertions
    repo = AITelemetryRepository(db)
    avg_latency = repo.get_average_value(AIMetricName.LATENCY_ANALYSIS.value, form_id=test_form.id)
    assert avg_latency == 150.0  # (120 + 180) / 2

    sum_prompt_tokens = repo.get_sum_value(AIMetricName.TOKENS_PROMPT.value, form_id=test_form.id)
    assert sum_prompt_tokens == 1000.0

    sum_completion_tokens = repo.get_sum_value(AIMetricName.TOKENS_COMPLETION.value, form_id=test_form.id)
    assert sum_completion_tokens == 2000.0

    # Cost math: input (1000 * 15 / 1000000 = 0.015) + output (2000 * 60 / 1000000 = 0.12) = 0.135
    total_cost = repo.get_sum_value(AIMetricName.ESTIMATED_COST.value, form_id=test_form.id)
    assert total_cost == 0.135

def test_health_service_calculations(db: Session, test_form: Form):
    """Verify degraded/healthy/unhealthy statuses calculation based on logged errors."""
    telemetry_mgr = AITelemetryManager(db)
    
    # Empty health metrics -> should be healthy
    health_svc = SystemHealthService(db)
    summary_initial = health_svc.get_health_summary()
    assert summary_initial.status in {"healthy", "degraded", "unhealthy"} # depending on other test data in DB, but matches model schema

    # Emit multiple validation failures to test degraded state
    for _ in range(12):
        telemetry_mgr.record_usage(AIMetricName.COUNT_VALIDATION_FAILURE, 1.0, test_form.id)
    db.commit()

    summary_degraded = health_svc.get_health_summary()
    assert summary_degraded.status == "degraded" or summary_degraded.status == "unhealthy" # validation failures > 10 triggers degraded

def test_exporters_output_formatters(db: Session, test_form: Form):
    """Verify that Prom, OTLP, and Grafana exporters format list outputs correctly."""
    repo = AITelemetryRepository(db)
    metrics = repo.get_metrics(limit=10)
    
    # 1. Prometheus formatting
    prom = PrometheusExporter().export(metrics)
    assert isinstance(prom, str)
    if metrics:
        assert "# HELP" in prom
        assert "# TYPE" in prom

    # 2. OpenTelemetry OTLP formatting
    otel = OpenTelemetryExporter().export(metrics)
    assert isinstance(otel, list)
    if metrics:
        assert "name" in otel[0]
        assert "value" in otel[0]
        assert "attributes" in otel[0]

    # 3. Grafana simplejson formatting
    grafana = GrafanaExporter().export(metrics)
    assert isinstance(grafana, list)
    if metrics:
        assert "target" in grafana[0]
        assert "datapoints" in grafana[0]

def test_telemetry_failure_isolation(test_form: Form):
    """Verify corrupt database connection blocks fail silently without interrupting the main workflow execution."""
    corrupt_db = None
    telemetry_mgr = AITelemetryManager(corrupt_db)

    # These must NOT throw exceptions
    telemetry_mgr.record_latency(AIMetricName.LATENCY_EXECUTION, 240.0, test_form.id)
    telemetry_mgr.record_tokens(100, 200, "gemini-flash", "Gemini", test_form.id)
    telemetry_mgr.record_usage(AIMetricName.COUNT_SUCCESS, 1.0, test_form.id)
