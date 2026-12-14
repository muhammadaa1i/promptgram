"""/api/v1: list and add a post's comments, edit or delete a comment."""

from functools import partial
from typing import Any

from flask import Blueprint, g

from app.auth.guards import csrf_required, login_required
from app.comments.add_post_comment import add_post_comment
from app.comments.delete_own_comment import delete_own_comment
from app.comments.edit_own_comment import edit_own_comment
from app.comments.list_post_comments import list_post_comments
from app.comments.presenters import comment_out, comment_page_out
from app.comments.schemas import CommentCreate, CommentEdit
from app.core.body import parse_body
from app.core.paging import cursor_arg

comments_bp = Blueprint("comments", __name__, url_prefix="/api/v1")


@comments_bp.get("/posts/<int:post_id>/comments")
@login_required
def read(post_id: int) -> dict[str, Any]:
    return comment_page_out(list_post_comments(post_id, cursor_arg))


@comments_bp.post("/posts/<int:post_id>/comments")
@csrf_required
@login_required
def create(post_id: int) -> tuple[dict[str, Any], int]:
    read_body = partial(parse_body, CommentCreate)
    view = add_post_comment(post_id, g.user.id, read_body)
    return comment_out(view).model_dump(), 201


@comments_bp.patch("/comments/<int:comment_id>")
@csrf_required
@login_required
def edit(comment_id: int) -> dict[str, Any]:
    read_body = partial(parse_body, CommentEdit)
    view = edit_own_comment(comment_id, g.user.id, read_body)
    return comment_out(view).model_dump()


@comments_bp.delete("/comments/<int:comment_id>")
@csrf_required
@login_required
def delete(comment_id: int) -> tuple[str, int]:
    delete_own_comment(comment_id, g.user.id)
    return "", 204
