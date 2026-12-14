"""/api/v1/posts: feed, create, read, edit, delete."""

from functools import partial
from typing import Any

from flask import Blueprint, g

from app.auth.guards import csrf_required, login_required
from app.core.body import parse_body
from app.core.paging import cursor_arg, flag_arg
from app.core.storage import file_store
from app.feed.pages import list_posts
from app.feed.presenters import page_out, post_out
from app.http.posts.delete_own_post import delete_own_post
from app.http.posts.edit_own_post import edit_own_post
from app.http.posts.publish_post import publish_post
from app.http.posts.show_post import show_post
from app.posts.schemas import PostCreate, PostPatch

posts_bp = Blueprint("posts", __name__, url_prefix="/api/v1/posts")


@posts_bp.get("")
@login_required
def feed() -> dict[str, Any]:
    following = flag_arg("following")
    return page_out(list_posts(g.user.id, cursor_arg(), following=following))


@posts_bp.post("")
@csrf_required
@login_required
def create() -> tuple[dict[str, Any], int]:
    view = publish_post(g.user.id, partial(parse_body, PostCreate))
    return post_out(view).model_dump(), 201


@posts_bp.get("/<int:post_id>")
@login_required
def read(post_id: int) -> dict[str, Any]:
    return post_out(show_post(post_id, g.user.id)).model_dump()


@posts_bp.patch("/<int:post_id>")
@csrf_required
@login_required
def edit(post_id: int) -> dict[str, Any]:
    body = partial(parse_body, PostPatch)
    return post_out(edit_own_post(post_id, g.user.id, body)).model_dump()


@posts_bp.delete("/<int:post_id>")
@csrf_required
@login_required
def delete(post_id: int) -> tuple[str, int]:
    delete_own_post(post_id, g.user.id, file_store())
    return "", 204
