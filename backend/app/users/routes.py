"""/api/v1/users: public profiles and their posts."""

from typing import Any

from flask import Blueprint, g

from app.auth.guards import login_required
from app.core.paging import cursor_arg
from app.feed.presenters import page_out
from app.users import member_posts as posts_case
from app.users.presenters import profile_out
from app.users.service import get_profile

users_bp = Blueprint("users", __name__, url_prefix="/api/v1/users")


@users_bp.get("/<username>")
@login_required
def profile(username: str) -> dict[str, Any]:
    return profile_out(get_profile(username, g.user.id))


@users_bp.get("/<username>/posts")
@login_required
def member_posts(username: str) -> dict[str, Any]:
    page = posts_case.member_posts(username, g.user.id, cursor_arg)
    return page_out(page)
