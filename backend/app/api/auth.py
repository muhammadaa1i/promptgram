"""/api/v1/auth: csrf, register, login, logout, me."""

from ipaddress import ip_address
from typing import Any

from flask import Blueprint, g, request

from app.api.guards import csrf_required, login_required
from app.api.session import end_session, ensure_csrf_token, start_session
from app.core.body import parse_body
from app.models.user import User
from app.schemas.auth import AuthOut, CsrfOut, LoginBody, RegisterBody, UserOut
from app.services.login_limit import authenticate_counted, enforce_login_limit
from app.services.users import register_user

# Shared bucket when the server reports no peer (never behind gunicorn).
UNKNOWN_IP = "::"

auth_bp = Blueprint("auth", __name__, url_prefix="/api/v1/auth")


def _logged_in(user: User) -> dict[str, Any]:
    token = start_session(user.id)
    user_out = UserOut.model_validate(user)
    return AuthOut(user=user_out, csrf_token=token).model_dump()


@auth_bp.get("/csrf")
def csrf() -> dict[str, Any]:
    return CsrfOut(csrf_token=ensure_csrf_token()).model_dump()


@auth_bp.post("/register")
@csrf_required
def register() -> tuple[dict[str, Any], int]:
    body = parse_body(RegisterBody)
    user = register_user(body.username, body.email, body.password)
    return _logged_in(user), 201


@auth_bp.post("/login")
@csrf_required
def login() -> dict[str, Any]:
    ip = _client_ip()
    enforce_login_limit(ip)
    body = parse_body(LoginBody)
    user = authenticate_counted(ip, body.login, body.password)
    return _logged_in(user)


def _client_ip() -> str:
    """The peer address; behind nginx, ProxyFix has set it from
    X-Forwarded-For (PROXY_HOPS). Anything that is not an IP shares
    one bucket, so it can't dodge the limit."""
    # inet has no IPv6 zone ids (fe80::1%eth0): drop the zone.
    addr = (request.remote_addr or UNKNOWN_IP).partition("%")[0]
    try:
        ip_address(addr)
    except ValueError:  # a proxy passed on a malformed X-Forwarded-For
        return UNKNOWN_IP
    return addr


@auth_bp.post("/logout")
@csrf_required
def logout() -> tuple[str, int]:
    end_session()
    return "", 204


@auth_bp.get("/me")
@login_required
def me() -> dict[str, Any]:
    return UserOut.model_validate(g.user).model_dump()
