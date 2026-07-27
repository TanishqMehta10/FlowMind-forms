from sqlalchemy import Column, BigInteger, String, ForeignKey, TIMESTAMP
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.db.database import Base


class Upload(Base):
    __tablename__ = "uploads"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    filename = Column(
        String(255),
        nullable=False
    )

    original_filename = Column(
        String(255),
        nullable=False
    )

    mime_type = Column(
        String(100),
        nullable=False
    )

    size = Column(
        BigInteger,
        nullable=False
    )

    storage_path = Column(
        String(512),
        nullable=False
    )

    uploaded_by = Column(
        BigInteger,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    created_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        nullable=False
    )

    # Relationships
    user = relationship("User")
