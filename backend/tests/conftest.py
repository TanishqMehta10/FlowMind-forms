import os
import pytest
from dotenv import load_dotenv

# 1. Load env variables from backend/.env
load_dotenv()

# 2. Redirect DB_NAME to workflow_test_db before any app modules are imported
os.environ["DB_NAME"] = "workflow_test_db"

from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL
from app.db.database import engine as test_engine, Base

def pytest_configure(config):
    """
    Ensure the test database exists and is populated with table schemas before tests run.
    """
    admin_url = URL.create(
        drivername="postgresql+psycopg2",
        username=os.getenv("DB_USER", "postgres"),
        password=os.getenv("DB_PASSWORD", "Tanishq@1032"),
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "5432")),
        database="postgres"
    )
    admin_engine = create_engine(admin_url, isolation_level="AUTOCOMMIT")
    with admin_engine.connect() as conn:
        # Check if database exists
        res = conn.execute(text("SELECT 1 FROM pg_database WHERE datname='workflow_test_db'"))
        if not res.scalar():
            conn.execute(text("CREATE DATABASE workflow_test_db"))
    
    # Bind engine and recreate tables for tests
    Base.metadata.create_all(bind=test_engine)

@pytest.fixture(scope="session", autouse=True)
def clean_test_db():
    """
    Yields to the test suite and cleans up (drops) all tables at the end of the session.
    """
    yield
    # Drop all tables after the test suite finishes using CASCADE
    with test_engine.connect() as conn:
        with conn.begin():
            conn.execute(text("DROP SCHEMA public CASCADE"))
            conn.execute(text("CREATE SCHEMA public"))
