from sqlalchemy import (
    Column,
    BigInteger,
    Integer,
    Boolean,
    ForeignKey,
    TIMESTAMP
)
from sqlalchemy.sql import func

from app.db.database import Base


class FormVersion(Base):
    __tablename__ = "form_versions"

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

    version_number = Column(
        Integer,
        nullable=False
    )

    is_published = Column(
        Boolean,
        default=False,
        nullable=False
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