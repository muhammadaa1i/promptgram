"""/api/v1/media/{id}: attachment bytes, for logged-in members only."""

from flask import Blueprint, Response, send_file

from app.auth.guards import login_required
from app.core import storage
from app.core.errors import NotFoundError
from app.models.attachment import Attachment
from app.services.attachments import get_attachment

media_bp = Blueprint("media", __name__, url_prefix="/api/v1/media")


def _send(row: Attachment) -> Response:
    path = storage.file_path(row.stored_name)
    if not path.is_file():
        raise NotFoundError("Attachment not found")
    return send_file(
        path,
        mimetype=row.content_type,
        as_attachment=row.kind == "file",
        download_name=row.original_name,
    )


@media_bp.get("/<int:attachment_id>")
@login_required
def read(attachment_id: int) -> Response:
    res = _send(get_attachment(attachment_id))
    res.headers["X-Content-Type-Options"] = "nosniff"
    res.headers["Cache-Control"] = "private"
    return res
