from sqlalchemy import (
    Column,
    BigInteger,
    String,
    Boolean,
    Integer,
    ForeignKey,
    TIMESTAMP,
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.db.database import Base


class Field(Base):
    __tablename__ = "fields"

    id = Column(BigInteger, primary_key=True, index=True)

    form_version_id = Column(
        BigInteger,
        ForeignKey("form_versions.id"),
        nullable=False
    )

    label = Column(
        String(255),
        nullable=False
    )

    field_key = Column(
        String(100),
        nullable=False,
        unique=True
    )

    field_type = Column(
        String(50),
        nullable=False
    )

    placeholder = Column(
        String(255)
    )

    default_value = Column(
        String(255)
    )

    is_required = Column(
        Boolean,
        default=False
    )

    sort_order = Column(
        Integer,
        default=1
    )

    created_at = Column(
        TIMESTAMP,
        server_default=func.now()
    )

    updated_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now()
    )

    # Relationships
    form_version = relationship("FormVersion", back_populates="fields")
    options = relationship("FieldOption", back_populates="field", cascade="all, delete-orphan", order_by="FieldOption.sort_order")