"""/api/v1/posts: feed, create, read, edit, delete."""

from typing import Any

from flask import Blueprint, g

from app.auth.guards import csrf_required, login_required
from app.core.body import parse_body
from app.core.errors import NotFoundError
from app.core.paging import cursor_arg
from app.posts import service as posts
from app.posts.feed import get_post_view, list_posts
from app.posts.presenters import page_out, post_out
from app.posts.schemas import PostCreate, PostPatch

posts_bp = Blueprint("posts", __name__, url_prefix="/api/v1/posts")


def _post_body(post_id: int) -> dict[str, Any]:
    view = get_post_view(post_id, g.user.id)
    if view is None:
        raise NotFoundError("Post not found")
    return post_out(view).model_dump()


@posts_bp.get("")
@login_required
def feed() -> dict[str, Any]:
    return page_out(list_posts(g.user.id, cursor_arg()))


@posts_bp.post("")
@csrf_required
@login_required
def create() -> tuple[dict[str, Any], int]:
    posts.enforce_post_limit(g.user.id)
    body = parse_body(PostCreate)
    post_id = posts.create_post(g.user.id, body.model_dump())
    return _post_body(post_id), 201


@posts_bp.get("/<int:post_id>")
@login_required
def read(post_id: int) -> dict[str, Any]:
    posts.ensure_post_id(post_id)
    return _post_body(post_id)


@posts_bp.patch("/<int:post_id>")
@csrf_required
@login_required
def edit(post_id: int) -> dict[str, Any]:
    post = posts.load_own_post(post_id, g.user.id)
    posts.update_post(post, parse_body(PostPatch).changes())
    return _post_body(post_id)


@posts_bp.delete("/<int:post_id>")
@csrf_required
@login_required
def delete(post_id: int) -> tuple[str, int]:
    posts.delete_post(posts.load_own_post(post_id, g.user.id))
    return "", 204
