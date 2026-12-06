"""Service results -> response bodies."""

from typing import Any

from app.models.attachment import Attachment
from app.schemas.attachment import AttachmentOut
from app.schemas.post import AuthorOut, PostOut, PostPage, ProfileOut
from app.services.feed import FeedPage, PostView
from app.services.profiles import Profile

MEDIA_URL = "/api/v1/media/{id}"


def attachment_out(row: Attachment) -> AttachmentOut:
    return AttachmentOut(
        id=row.id,
        post_id=row.post_id,
        kind=row.kind,
        content_type=row.content_type,
        original_name=row.original_name,
        size_bytes=row.size_bytes,
        url=MEDIA_URL.format(id=row.id),
        created_at=row.created_at,
    )


def post_out(view: PostView) -> PostOut:
    post = view.post
    return PostOut(
        id=post.id,
        author=AuthorOut(username=view.username),
        title=post.title,
        prompt=post.prompt,
        model=post.model,
        notes=post.notes,
        created_at=post.created_at,
        edited_at=post.edited_at,
        like_count=view.like_count,
        comment_count=view.comment_count,
        liked_by_me=view.liked_by_me,
        attachments=[attachment_out(row) for row in view.attachments],
    )


def page_out(page: FeedPage) -> dict[str, Any]:
    items = [post_out(view) for view in page.items]
    return PostPage(items=items, next_cursor=page.next_cursor).model_dump()


def profile_out(profile: Profile) -> dict[str, Any]:
    user = profile.user
    return ProfileOut(
        username=user.username,
        created_at=user.created_at,
        post_count=profile.post_count,
    ).model_dump()
