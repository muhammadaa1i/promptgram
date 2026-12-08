"""/api/v1/media/{id}: attachment bytes, for logged-in members only."""

from flask import Blueprint, Response, send_file

from app.attachments.open_media import open_media
from app.auth.guards import login_required
from app.core.storage import file_store

media_bp = Blueprint("media", __name__, url_prefix="/api/v1/media")


def _bare(content_type: str) -> str:
    """`text/markdown` of `text/markdown; charset=utf-8`: send_file adds
    the charset to text types itself, so passing it would double it."""
    return content_type.partition(";")[0].strip()


@media_bp.get("/<int:attachment_id>")
@login_required
def read(attachment_id: int) -> Response:
    media = open_media(attachment_id, file_store())
    res = send_file(
        media.path,
        mimetype=_bare(media.row.content_type),
        as_attachment=media.row.kind == "file",
        download_name=media.row.original_name,
    )
    res.headers["X-Content-Type-Options"] = "nosniff"
    res.headers["Cache-Control"] = "private, max-age=86400"
    return res
