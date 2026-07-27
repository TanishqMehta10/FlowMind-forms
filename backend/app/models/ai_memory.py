from sqlalchemy import Column, BigInteger, String, ForeignKey, TIMESTAMP, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.db.database import Base

class AIMemoryRecommendationHistory(Base):
    """
    Tracks which recommendations were generated, and whether they were accepted, rejected, or ignored.
    """
    __tablename__ = "ai_memory_recommendation_history"

    id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)
    timestamp = Column(TIMESTAMP, server_default=func.now(), nullable=False)
    recommendation_id = Column(String(100), nullable=False, index=True)
    form_id = Column(BigInteger, ForeignKey("forms.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(BigInteger, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    category = Column(String(50), nullable=False)
    action_type = Column(String(50), nullable=False)
    decision = Column(String(20), nullable=False, default="pending")  # pending, accepted, rejected, ignored
    details_json = Column(JSON, nullable=True)

    # Relationships
    form = relationship("Form")
    user = relationship("User")


class AIMemoryOrgPreference(Base):
    """
    Stores organization-wide preferences, such as naming conventions, styles, policies.
    """
    __tablename__ = "ai_memory_org_preferences"

    id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)
    org_id = Column(BigInteger, nullable=True, default=1)
    preference_key = Column(String(100), nullable=False, unique=True, index=True)
    preference_value = Column(String(255), nullable=False)
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now(), nullable=False)


class AIMemoryUserPreference(Base):
    """
    Stores user-specific lightweight preferences.
    """
    __tablename__ = "ai_memory_user_preferences"

    id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)
    user_id = Column(BigInteger, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    preference_key = Column(String(100), nullable=False, index=True)
    preference_value = Column(String(255), nullable=False)
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    user = relationship("User")
