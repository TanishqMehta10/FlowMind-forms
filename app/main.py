from fastapi import FastAPI
from sqlalchemy import text

from app.db.database import engine, Base

# Import models so SQLAlchemy knows about them
from app.models.user import User
from app.models.form import Form
from app.models.form_version import FormVersion
from app.models.field import Field

# Import API routers
from app.api.users import router as users_router
from app.api.auth import router as auth_router
from app.api.forms import router as forms_router
from app.api.form_version import router as form_version_router
from app.api.fields import router as fields_router

app = FastAPI(
    title="Workflow Automation API",
    version="1.0.0"
)

# Create database tables (Development Only)
Base.metadata.create_all(bind=engine)

# ==========================
# Register API Routers
# ==========================
app.include_router(users_router)
app.include_router(auth_router)
app.include_router(forms_router)
app.include_router(form_version_router)
app.include_router(fields_router)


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