import pytest
from sqlalchemy import func, select

from app.comments.models import Comment
from app.core.extensions import db
from app.likes.models import Like
from tests.support.factories import make_comment, make_like
from tests.support.posts import BASE, Member, assert_error


def _delete(member: Member, post_id: int):
    return member.send("DELETE", f"{BASE}/{post_id}")


@pytest.mark.usefixtures("ctx")
def test_author_deletes_with_likes_and_comments(
    alice: Member, bob: Member
) -> None:
    post_id = alice.create().get_json()["id"]
    make_like(post_id, bob.id)
    make_comment(post_id, bob.id)
    res = _delete(alice, post_id)
    assert res.status_code == 204
    assert res.get_data() == b""
    assert_error(alice.get(f"{BASE}/{post_id}"), 404, "not_found")
    for model in (Like, Comment):
        count = db.session.scalar(select(func.count()).select_from(model))
        assert count == 0


def test_stranger_cannot_delete(alice: Member, bob: Member) -> None:
    post_id = alice.create().get_json()["id"]
    assert_error(_delete(bob, post_id), 403, "forbidden")
    assert alice.get(f"{BASE}/{post_id}").status_code == 200


def test_deleting_twice_is_404(alice: Member) -> None:
    post_id = alice.create().get_json()["id"]
    _delete(alice, post_id)
    assert_error(_delete(alice, post_id), 404, "not_found")
