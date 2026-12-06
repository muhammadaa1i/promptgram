"""/api/v1: upload a file to a post, delete an attachment."""

from typing import Any

from flask import Blueprint, g

from app.attachments.delete_own_attachment import delete_own_attachment
from app.attachments.presenters import attachment_out
from app.attachments.upload_attachment import upload_attachment
from app.attachments.uploads import read_upload
from app.auth.guards import csrf_required, login_required
from app.core.storage import file_store

attachments_bp = Blueprint("attachments", __name__, url_prefix="/api/v1")


@attachments_bp.post("/posts/<int:post_id>/attachments")
@csrf_required
@login_required
def create(post_id: int) -> tuple[dict[str, Any], int]:
    row = upload_attachment(post_id, g.user.id, read_upload, file_store())
    return attachment_out(row).model_dump(), 201


@attachments_bp.delete("/attachments/<int:attachment_id>")
@csrf_required
@login_required
def delete(attachment_id: int) -> tuple[str, int]:
    delete_own_attachment(attachment_id, g.user.id, file_store())
    return "", 204
