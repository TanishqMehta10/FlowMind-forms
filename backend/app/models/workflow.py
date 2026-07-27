from sqlalchemy import (
    Column,
    BigInteger,
    String,
    Text,
    ForeignKey,
    Integer,
    Boolean,
    TIMESTAMP,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.db.database import Base


class WorkflowDefinition(Base):
    """
    SQLAlchemy model representing the workflow_definitions database table.
    """
    __tablename__ = "workflow_definitions"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    form_id = Column(
        BigInteger,
        ForeignKey("forms.id", ondelete="CASCADE"),
        nullable=False
    )

    name = Column(
        String(255),
        nullable=False
    )

    description = Column(
        Text,
        nullable=True
    )

    version_number = Column(
        Integer,
        nullable=False,
        default=1
    )

    is_default = Column(
        Boolean,
        nullable=False,
        default=False
    )

    is_active = Column(
        Boolean,
        nullable=False,
        default=True
    )

    created_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        nullable=False
    )

    updated_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )

    # Relationships
    form = relationship("Form")
    steps = relationship("WorkflowStep", back_populates="workflow_definition", cascade="all, delete-orphan", order_by="WorkflowStep.step_order")

    __table_args__ = (
        UniqueConstraint("form_id", "version_number", name="uq_form_workflow_version"),
    )


class WorkflowStep(Base):
    """
    SQLAlchemy model representing the workflow_steps database table.
    """
    __tablename__ = "workflow_steps"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    workflow_definition_id = Column(
        BigInteger,
        ForeignKey("workflow_definitions.id", ondelete="CASCADE"),
        nullable=False
    )

    step_order = Column(
        Integer,
        nullable=False
    )

    name = Column(
        String(255),
        nullable=False
    )

    step_type = Column(
        String(50),
        nullable=False
    )

    assignee_type = Column(
        String(50),
        nullable=False
    )

    assigned_user_id = Column(
        BigInteger,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    assigned_role = Column(
        String(50),
        nullable=True
    )

    escalation_timeout_mins = Column(
        Integer,
        nullable=True
    )

    is_active = Column(
        Boolean,
        nullable=False,
        default=True
    )

    created_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        nullable=False
    )

    updated_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )

    # Relationships
    workflow_definition = relationship("WorkflowDefinition", back_populates="steps")
    assigned_user = relationship("User")

    __table_args__ = (
        UniqueConstraint("workflow_definition_id", "step_order", name="uq_step_order_per_version"),
    )


class WorkflowInstance(Base):
    """
    SQLAlchemy model representing the workflow_instances database table.
    """
    __tablename__ = "workflow_instances"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    workflow_definition_id = Column(
        BigInteger,
        ForeignKey("workflow_definitions.id"),
        nullable=False
    )

    workflow_definition_version = Column(
        Integer,
        nullable=False
    )

    submission_id = Column(
        BigInteger,
        ForeignKey("form_submissions.id"),
        nullable=False
    )

    current_step_id = Column(
        BigInteger,
        ForeignKey("workflow_steps.id", ondelete="SET NULL"),
        nullable=True
    )

    status = Column(
        String(50),
        nullable=False,
        default="pending"
    )

    started_by = Column(
        BigInteger,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    started_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        nullable=False
    )

    completed_at = Column(
        TIMESTAMP,
        nullable=True
    )

    created_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        nullable=False
    )

    updated_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )

    # Relationships
    workflow_definition = relationship("WorkflowDefinition")
    submission = relationship("FormSubmission")
    current_step = relationship("WorkflowStep")
    started_by_user = relationship("User")


class WorkflowTask(Base):
    """
    SQLAlchemy model representing the workflow_tasks database table.
    """
    __tablename__ = "workflow_tasks"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    workflow_instance_id = Column(
        BigInteger,
        ForeignKey("workflow_instances.id", ondelete="CASCADE"),
        nullable=False
    )

    workflow_step_id = Column(
        BigInteger,
        ForeignKey("workflow_steps.id"),
        nullable=False
    )

    assigned_to_user_id = Column(
        BigInteger,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    assigned_to_role = Column(
        String(50),
        nullable=True
    )

    assigned_by = Column(
        BigInteger,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    claimed_by = Column(
        BigInteger,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    status = Column(
        String(50),
        nullable=False,
        default="pending"
    )

    due_at = Column(
        TIMESTAMP,
        nullable=True
    )

    completed_at = Column(
        TIMESTAMP,
        nullable=True
    )

    comments = Column(
        Text,
        nullable=True
    )

    is_active = Column(
        Boolean,
        nullable=False,
        default=True
    )

    created_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        nullable=False
    )

    updated_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )

    # Relationships
    workflow_instance = relationship("WorkflowInstance")
    workflow_step = relationship("WorkflowStep")
    assigned_user = relationship("User", foreign_keys=[assigned_to_user_id])
    assigned_by_user = relationship("User", foreign_keys=[assigned_by])
    claimed_by_user = relationship("User", foreign_keys=[claimed_by])


class WorkflowAuditLog(Base):
    """
    SQLAlchemy model representing the workflow_audit_logs database table.
    """
    __tablename__ = "workflow_audit_logs"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    workflow_instance_id = Column(
        BigInteger,
        ForeignKey("workflow_instances.id", ondelete="CASCADE"),
        nullable=False
    )

    workflow_step_id = Column(
        BigInteger,
        ForeignKey("workflow_steps.id", ondelete="SET NULL"),
        nullable=True
    )

    task_id = Column(
        BigInteger,
        ForeignKey("workflow_tasks.id", ondelete="SET NULL"),
        nullable=True
    )

    actor_id = Column(
        BigInteger,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    action = Column(
        String(50),
        nullable=False
    )

    previous_status = Column(
        String(50),
        nullable=True
    )

    new_status = Column(
        String(50),
        nullable=False
    )

    log_metadata = Column(
        "metadata",
        JSONB,
        nullable=True
    )

    created_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        nullable=False
    )

    # Relationships
    workflow_instance = relationship("WorkflowInstance")
    workflow_step = relationship("WorkflowStep")
    task = relationship("WorkflowTask")
    actor = relationship("User")
