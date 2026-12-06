"""/api/v1/media/{id}: attachment bytes, for logged-in members only."""

from flask import Blueprint, Response, send_file

from app.attachments.open_media import open_media
from app.auth.guards import login_required
from app.core.storage import file_store

media_bp = Blueprint("media", __name__, url_prefix="/api/v1/media")


@media_bp.get("/<int:attachment_id>")
@login_required
def read(attachment_id: int) -> Response:
    media = open_media(attachment_id, file_store())
    res = send_file(
        media.path,
        mimetype=media.row.content_type,
        as_attachment=media.row.kind == "file",
        download_name=media.row.original_name,
    )
    res.headers["X-Content-Type-Options"] = "nosniff"
    res.headers["Cache-Control"] = "private, max-age=86400"
    return res
