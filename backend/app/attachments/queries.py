"""Read attachments for other features: post delete and the feed."""

from collections import defaultdict

from sqlalchemy import select

from app.attachments.models import Attachment
from app.core.extensions import db


def stored_names_of(post_id: int) -> list[str]:
    query = select(Attachment.stored_name).where(Attachment.post_id == post_id)
    return list(db.session.scalars(query))


def attachments_by_post(post_ids: list[int]) -> dict[int, list[Attachment]]:
    """Each post's attachments, oldest first, in one query."""
    query = (
        select(Attachment)
        .where(Attachment.post_id.in_(post_ids))
        .order_by(Attachment.post_id, Attachment.id)
    )
    grouped: dict[int, list[Attachment]] = defaultdict(list)
    for row in db.session.scalars(query):
        grouped[row.post_id].append(row)
    return grouped
