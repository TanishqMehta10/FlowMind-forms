from sqlalchemy import (
    Column,
    BigInteger,
    String,
    Text,
    ForeignKey,
    TIMESTAMP,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.db.database import Base


class FormSubmission(Base):
    """
    SQLAlchemy model representing the form_submissions database table.
    """
    __tablename__ = "form_submissions"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    form_id = Column(
        BigInteger,
        ForeignKey("forms.id"),
        nullable=False
    )

    form_version_id = Column(
        BigInteger,
        ForeignKey("form_versions.id"),
        nullable=False
    )

    status = Column(
        String(50),
        nullable=False,
        default="submitted"
    )

    submitted_by = Column(
        BigInteger,
        ForeignKey("users.id"),
        nullable=True
    )

    ip_address = Column(
        String(45),
        nullable=True
    )

    user_agent = Column(
        Text,
        nullable=True
    )

    submitted_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        nullable=False
    )

    # Relationships
    form = relationship("Form")
    form_version = relationship("FormVersion")
    answers = relationship("SubmissionAnswer", back_populates="submission", cascade="all, delete-orphan")


class SubmissionAnswer(Base):
    """
    SQLAlchemy model representing the submission_answers database table.
    Preserves historical submission answers even if forms or fields change.
    """
    __tablename__ = "submission_answers"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    submission_id = Column(
        BigInteger,
        ForeignKey("form_submissions.id", ondelete="CASCADE"),
        nullable=False
    )

    field_id = Column(
        BigInteger,
        ForeignKey("fields.id", ondelete="SET NULL"),
        nullable=True
    )

    field_key = Column(
        String(100),
        nullable=False
    )

    field_label = Column(
        String(255),
        nullable=False
    )

    field_type = Column(
        String(50),
        nullable=False
    )

    answer_value = Column(
        Text,
        nullable=True
    )

    answer_json = Column(
        JSONB,
        nullable=True
    )

    # Relationships
    submission = relationship("FormSubmission", back_populates="answers")
    field = relationship("Field")
