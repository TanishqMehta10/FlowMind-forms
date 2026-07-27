from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.db.database import engine, Base

# Import models so SQLAlchemy creates tables
from app.models.user import User
from app.models.form import Form
from app.models.form_version import FormVersion
from app.models.field import Field
from app.models.field_option import FieldOption
from app.models.conditional_rule import ConditionalRule
from app.models.ai_copilot import AICopilotBlueprint, AIFormAnalysis
from app.models.ai_audit import AIAuditEvent
from app.models.ai_telemetry import AITelemetryMetric
from app.models.ai_memory import AIMemoryRecommendationHistory, AIMemoryOrgPreference, AIMemoryUserPreference

# Import API routers
from app.api.users import router as users_router
from app.api.auth import router as auth_router
from app.api.forms import router as forms_router
from app.api.form_version import router as form_version_router
from app.api.fields import router as fields_router
from app.api.field_options import router as field_options_router
from app.api.conditional_rules import router as conditional_rules_router
from app.api.rule_engine import router as rule_engine_router
from app.api.public_forms import router as public_forms_router
from app.api.submissions import router as submissions_router
from app.api.workflow_definitions import router as workflow_definitions_router
from app.api.workflow_steps import router as workflow_steps_router
from app.api.workflow_instances import router as workflow_instances_router
from app.api.workflow_tasks import router as workflow_tasks_router
from app.api.workflow_engine import router as workflow_engine_router
from app.api.workflow_actions import router as workflow_actions_router
from app.api.dashboard import router as dashboard_router
from app.api.uploads import router as uploads_router
from app.api.analytics import router as analytics_router
from app.api.export import router as export_router
from app.api.responses import router as responses_router
from app.api.audit_logs import router as audit_logs_router
from app.api.notifications import router as notifications_router
from app.api.ai_copilot import router as ai_copilot_router

# Import Exception Handler
from app.exceptions.custom_exceptions import AppException
from app.exceptions.handlers import app_exception_handler

app = FastAPI(
    title="Workflow Automation API",
    version="1.0.0"
)

# ==========================
# CORS Middleware
# ==========================
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==========================
# Register Global Exception Handler
# ==========================
app.add_exception_handler(
    AppException,
    app_exception_handler
)

# ==========================
# Create database tables (Development Only)
# ==========================
Base.metadata.create_all(bind=engine)

# ==========================
# Register API Routers
# ==========================
app.include_router(users_router)
app.include_router(auth_router)
app.include_router(forms_router)
app.include_router(form_version_router)
app.include_router(fields_router)
app.include_router(field_options_router)
app.include_router(conditional_rules_router)
app.include_router(rule_engine_router)
app.include_router(public_forms_router)
app.include_router(submissions_router)
app.include_router(workflow_definitions_router)
app.include_router(workflow_steps_router)
app.include_router(workflow_instances_router)
app.include_router(workflow_tasks_router)
app.include_router(workflow_engine_router)
app.include_router(workflow_actions_router)
app.include_router(dashboard_router)
app.include_router(uploads_router)
app.include_router(analytics_router)
app.include_router(export_router)
app.include_router(responses_router)
app.include_router(audit_logs_router)
app.include_router(notifications_router)
app.include_router(ai_copilot_router)


@app.get("/")
def root():
    return {
        "message": "Workflow Automation API Running Successfully 🚀"
    }


@app.get("/db-test")
def db_test():
    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("SELECT current_database();")
            )
            db_name = result.scalar()

        return {
            "status": "Connected Successfully",
            "database": db_name
        }

    except Exception as e:
        return {
            "status": "Connection Failed",
            "error": str(e)
        }