from sqlalchemy import (
    Column,
    BigInteger,
    String,
    Integer,
    ForeignKey,
    TIMESTAMP,
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.db.database import Base


class FieldOption(Base):
    __tablename__ = "field_options"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True
    )

    field_id = Column(
        BigInteger,
        ForeignKey("fields.id"),
        nullable=False
    )

    label = Column(
        String(255),
        nullable=False
    )

    value = Column(
        String(255),
        nullable=False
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
    field = relationship("Field", back_populates="options")