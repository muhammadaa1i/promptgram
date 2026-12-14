"""/api/v1/posts/{id}/bookmark: save and unsave (both idempotent)."""

from typing import Any

from flask import Blueprint, g

from app.auth.guards import csrf_required, login_required
from app.bookmarks.bookmark_post import bookmark_post
from app.bookmarks.schemas import BookmarkOut
from app.bookmarks.unbookmark_post import unbookmark_post

bookmarks_bp = Blueprint("bookmarks", __name__, url_prefix="/api/v1/posts")


@bookmarks_bp.put("/<int:post_id>/bookmark")
@csrf_required
@login_required
def create(post_id: int) -> dict[str, Any]:
    saved = bookmark_post(post_id, g.user.id)
    return BookmarkOut(bookmarked=saved).model_dump()


@bookmarks_bp.delete("/<int:post_id>/bookmark")
@csrf_required
@login_required
def delete(post_id: int) -> dict[str, Any]:
    saved = unbookmark_post(post_id, g.user.id)
    return BookmarkOut(bookmarked=saved).model_dump()
