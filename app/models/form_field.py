from sqlalchemy import (
    Column,
    BigInteger,
    String,
    Boolean,
    Integer,
    JSON,
    ForeignKey,
    TIMESTAMP
)
from sqlalchemy.sql import func

from app.db.database import Base


class FormField(Base):
    __tablename__ = "fields"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    form_version_id = Column(
        BigInteger,
        ForeignKey("form_versions.id"),
        nullable=False
    )

    label = Column(
        String(255),
        nullable=False
    )

    field_name = Column(
        String(255),
        nullable=False
    )

    field_type = Column(
        String(50),
        nullable=False
    )

    placeholder = Column(
        String(255),
        nullable=True
    )

    required = Column(
        Boolean,
        default=False,
        nullable=False
    )

    display_order = Column(
        Integer,
        nullable=False
    )

    validation_config = Column(
        JSON,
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