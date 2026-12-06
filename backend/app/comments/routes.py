"""/api/v1: list and add a post's comments, delete a comment."""

from typing import Any

from flask import Blueprint, g

from app.auth.guards import csrf_required, login_required
from app.comments import service as comments
from app.comments.listing import comment_view, list_comments
from app.comments.schemas import CommentCreate
from app.comments.social_presenters import comment_out, comment_page_out
from app.core.body import parse_body
from app.core.paging import cursor_arg
from app.posts.service import hold_post

comments_bp = Blueprint("comments", __name__, url_prefix="/api/v1")


@comments_bp.get("/posts/<int:post_id>/comments")
@login_required
def read(post_id: int) -> dict[str, Any]:
    hold_post(post_id)
    return comment_page_out(list_comments(post_id, cursor_arg()))


@comments_bp.post("/posts/<int:post_id>/comments")
@csrf_required
@login_required
def create(post_id: int) -> tuple[dict[str, Any], int]:
    comments.enforce_comment_limit(g.user.id)
    hold_post(post_id)
    body = parse_body(CommentCreate)
    row = comments.add_comment(post_id, g.user.id, body.body)
    return comment_out(comment_view(row)).model_dump(), 201


@comments_bp.delete("/comments/<int:comment_id>")
@csrf_required
@login_required
def delete(comment_id: int) -> tuple[str, int]:
    comments.delete_comment(comments.load_own_comment(comment_id, g.user.id))
    return "", 204
