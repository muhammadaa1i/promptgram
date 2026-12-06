"""Use case: the author deletes a comment. Found, owner, then delete."""

from app.comments.lookup import load_own_comment
from app.comments.service import delete_comment


def delete_own_comment(comment_id: int, member_id: int) -> None:
    delete_comment(load_own_comment(comment_id, member_id))
