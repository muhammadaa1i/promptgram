"""/api/v1/users/{username}/follow: follow and unfollow (idempotent)."""

from typing import Any

from flask import Blueprint, g

from app.auth.guards import csrf_required, login_required
from app.follows.presenters import follow_out
from app.http.follows.follow_member import follow_member
from app.http.follows.unfollow_member import unfollow_member

follows_bp = Blueprint("follows", __name__, url_prefix="/api/v1/users")


@follows_bp.put("/<username>/follow")
@csrf_required
@login_required
def follow(username: str) -> dict[str, Any]:
    return follow_out(follow_member(username, g.user.id))


@follows_bp.delete("/<username>/follow")
@csrf_required
@login_required
def unfollow(username: str) -> dict[str, Any]:
    return follow_out(unfollow_member(username, g.user.id))
