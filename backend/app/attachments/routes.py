"""/api/v1: upload a file to a post, delete an attachment."""

from typing import Any

from flask import Blueprint, g

from app.attachments import service as attachments
from app.attachments.uploads import read_upload
from app.auth.guards import csrf_required, login_required
from app.posts.presenters import attachment_out
from app.posts.service import load_own_post

attachments_bp = Blueprint("attachments", __name__, url_prefix="/api/v1")


@attachments_bp.post("/posts/<int:post_id>/attachments")
@csrf_required
@login_required
def create(post_id: int) -> tuple[dict[str, Any], int]:
    attachments.enforce_upload_limit(g.user.id)
    load_own_post(post_id, g.user.id)
    upload = read_upload()
    row = attachments.add_attachment(
        post_id, g.user.id, upload.name, upload.data
    )
    return attachment_out(row).model_dump(), 201


@attachments_bp.delete("/attachments/<int:attachment_id>")
@csrf_required
@login_required
def delete(attachment_id: int) -> tuple[str, int]:
    row = attachments.load_own_attachment(attachment_id, g.user.id)
    attachments.delete_attachment(row)
    return "", 204
