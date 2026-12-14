"""Use case: the author edits a comment. Limit, found, owner, then
body."""

from collections.abc import Callable

from app.comments.listing import CommentView, comment_view
from app.comments.lookup import load_own_comment
from app.comments.schemas import CommentEdit
from app.comments.service import enforce_comment_limit, update_comment


def edit_own_comment(
    comment_id: int, member_id: int, read_body: Callable[[], CommentEdit]
) -> CommentView:
    enforce_comment_limit(member_id)
    row = load_own_comment(comment_id, member_id)
    update_comment(row, read_body().body)
    return comment_view(row)
