from sqlalchemy import (
    Column,
    BigInteger,
    String,
    Integer,
    Boolean,
    ForeignKey,
    TIMESTAMP,
    Text,
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.database import Base


class ConditionalRule(Base):
    """
    SQLAlchemy model representing the conditional_rules database table.
    """
    __tablename__ = "conditional_rules"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True
    )

    form_version_id = Column(
        BigInteger,
        ForeignKey("form_versions.id"),
        nullable=False,
        index=True
    )

    source_field_id = Column(
        BigInteger,
        ForeignKey("fields.id"),
        nullable=False,
        index=True
    )

    target_field_id = Column(
        BigInteger,
        ForeignKey("fields.id"),
        nullable=False,
        index=True
    )

    operator = Column(
        String(50),
        nullable=False
    )

    comparison_value = Column(
        Text,
        nullable=True
    )

    action_type = Column(
        String(50),
        nullable=False
    )

    execution_order = Column(
        Integer,
        default=1,
        nullable=False
    )

    is_active = Column(
        Boolean,
        default=True,
        nullable=False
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
    form_version = relationship("FormVersion", back_populates="rules")
