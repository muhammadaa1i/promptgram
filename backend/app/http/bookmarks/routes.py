"""/api/v1/me/bookmarks: the caller's own saved posts (private)."""

from typing import Any

from flask import Blueprint, g

from app.auth.guards import login_required
from app.core.paging import cursor_arg
from app.feed.presenters import page_out
from app.http.bookmarks.saved_page import saved_posts

me_bp = Blueprint("me", __name__, url_prefix="/api/v1/me")


@me_bp.get("/bookmarks")
@login_required
def get_all() -> dict[str, Any]:
    return page_out(saved_posts(g.user.id, cursor_arg()))
