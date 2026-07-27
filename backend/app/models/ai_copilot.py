from sqlalchemy import Column, BigInteger, String, Text, ForeignKey, TIMESTAMP, Float, Integer, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.db.database import Base


class AICopilotBlueprint(Base):
    __tablename__ = "ai_copilot_blueprints"

    id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)
    user_id = Column(BigInteger, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    prompt = Column(Text, nullable=False)
    transcript = Column(Text, nullable=True)
    input_type = Column(String(20), nullable=False, default="text")  # "text" | "voice"
    provider = Column(String(50), nullable=False, default="Mock")    # "Mock" | "OpenAI" | "Gemini" | "Ollama"
    blueprint = Column(JSON, nullable=False)
    ai_confidence = Column(Float, nullable=False, default=100.0)
    generation_time_ms = Column(Integer, nullable=False, default=0)
    status = Column(String(20), nullable=False, default="pending")  # "pending" | "committed" | "failed"
    created_at = Column(TIMESTAMP, server_default=func.now(), nullable=False)

    user = relationship("User")


class AIFormAnalysis(Base):
    __tablename__ = "ai_form_analyses"

    id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)
    form_id = Column(BigInteger, ForeignKey("forms.id", ondelete="CASCADE"), nullable=False)
    scores = Column(JSON, nullable=False)  # overall, validation, security, accessibility, ux, performance, compliance
    recommendations = Column(JSON, nullable=False)
    created_at = Column(TIMESTAMP, server_default=func.now(), nullable=False)

    form = relationship("Form")
