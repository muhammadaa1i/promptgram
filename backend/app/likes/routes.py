"""/api/v1/posts/{id}/like: like and unlike (both idempotent)."""

from typing import Any

from flask import Blueprint, g

from app.auth.guards import csrf_required, login_required
from app.comments.social_presenters import like_out
from app.likes import service as likes

likes_bp = Blueprint("likes", __name__, url_prefix="/api/v1/posts")


@likes_bp.put("/<int:post_id>/like")
@csrf_required
@login_required
def like(post_id: int) -> dict[str, Any]:
    return like_out(likes.like(post_id, g.user.id))


@likes_bp.delete("/<int:post_id>/like")
@csrf_required
@login_required
def unlike(post_id: int) -> dict[str, Any]:
    return like_out(likes.unlike(post_id, g.user.id))
