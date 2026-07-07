from sqlalchemy import (
    Column,
    BigInteger,
    String,
    Text,
    ForeignKey,
    TIMESTAMP
)
from sqlalchemy.sql import func

from app.db.database import Base


class Form(Base):
    __tablename__ = "forms"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    title = Column(
        String(255),
        nullable=False
    )

    description = Column(
        Text,
        nullable=True
    )

    owner_id = Column(
        BigInteger,
        ForeignKey("users.id"),
        nullable=False
    )

    status = Column(
        String(20),
        nullable=False,
        default="draft"
    )

    current_version = Column(
        BigInteger,
        nullable=False,
        default=1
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