"""/api/v1/auth: csrf, register, login, logout, me."""

from functools import partial
from typing import Any

from flask import Blueprint, g

from app.auth.bodies import LoginBody, RegisterBody
from app.auth.client_ip import client_ip
from app.auth.csrf_token import ensure_csrf_token
from app.auth.guards import csrf_required, login_required
from app.auth.log_in import log_in
from app.auth.register_member import register_member
from app.auth.schemas import CsrfOut, UserOut
from app.auth.session import end_session
from app.core.body import parse_body

auth_bp = Blueprint("auth", __name__, url_prefix="/api/v1/auth")


@auth_bp.get("/csrf")
def csrf() -> dict[str, Any]:
    return CsrfOut(csrf_token=ensure_csrf_token()).model_dump()


@auth_bp.post("/register")
@csrf_required
def register() -> tuple[dict[str, Any], int]:
    out = register_member(client_ip(), partial(parse_body, RegisterBody))
    return out.model_dump(), 201


@auth_bp.post("/login")
@csrf_required
def login() -> dict[str, Any]:
    return log_in(client_ip(), partial(parse_body, LoginBody)).model_dump()


@auth_bp.post("/logout")
@csrf_required
def logout() -> tuple[str, int]:
    end_session()
    return "", 204


@auth_bp.get("/me")
@login_required
def me() -> dict[str, Any]:
    return UserOut.model_validate(g.user).model_dump()
