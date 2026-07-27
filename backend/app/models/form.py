from sqlalchemy import (
    Column,
    BigInteger,
    String,
    Text,
    ForeignKey,
    TIMESTAMP,
    Boolean
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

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

    published_version_id = Column(
        BigInteger,
        ForeignKey("form_versions.id"),
        nullable=True
    )

    slug = Column(
        String(255),
        unique=True,
        index=True,
        nullable=True
    )

    is_public = Column(
        Boolean,
        default=False,
        nullable=False
    )

    is_archived = Column(
        Boolean,
        default=False,
        nullable=False
    )

    share_token = Column(
        String(255),
        unique=True,
        index=True,
        nullable=True
    )

    published_at = Column(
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
    published_version = relationship("FormVersion", foreign_keys=[published_version_id])

    @property
    def is_published(self) -> bool:
        return self.is_public