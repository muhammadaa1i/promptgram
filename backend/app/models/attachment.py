"""A file attached to a post. The bytes live in UPLOAD_DIR/<stored_name>."""

from datetime import datetime

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    Integer,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.models import Base

MAX_SIZE = 5 * 1024 * 1024


class Attachment(Base):
    __tablename__ = "attachments"
    __table_args__ = (
        CheckConstraint(
            "kind IN ('image', 'file')", name="ck_attachments_kind"
        ),
        CheckConstraint(
            f"size_bytes BETWEEN 1 AND {MAX_SIZE}",
            name="ck_attachments_size",
        ),
        UniqueConstraint("stored_name", name="uq_attachments_stored_name"),
        Index("ix_attachments_post", "post_id", "id"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(), primary_key=True)
    post_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("posts.id", ondelete="CASCADE")
    )
    kind: Mapped[str] = mapped_column(String(5))
    content_type: Mapped[str] = mapped_column(String(100))
    original_name: Mapped[str] = mapped_column(String(255))
    stored_name: Mapped[str] = mapped_column(String(32))
    size_bytes: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
