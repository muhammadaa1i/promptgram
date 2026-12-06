"""/api/v1/auth: csrf, register, login, logout, me."""

from typing import Any

from flask import Blueprint, g

from app.api.body import parse_body
from app.api.guards import csrf_required, login_required
from app.api.session import end_session, ensure_csrf_token, start_session
from app.models.user import User
from app.schemas.auth import AuthOut, CsrfOut, LoginBody, RegisterBody, UserOut
from app.services.users import authenticate, register_user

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
    body = parse_body(LoginBody)
    return _logged_in(authenticate(body.login, body.password))


@auth_bp.post("/logout")
@csrf_required
def logout() -> tuple[str, int]:
    end_session()
    return "", 204


@auth_bp.get("/me")
@login_required
def me() -> dict[str, Any]:
    return UserOut.model_validate(g.user).model_dump()
