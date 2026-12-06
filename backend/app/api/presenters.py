"""Service results -> response bodies."""

from typing import Any

from app.schemas.post import AuthorOut, PostOut, PostPage, ProfileOut
from app.services.feed import FeedPage, PostView
from app.services.profiles import Profile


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
        attachments=[],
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
