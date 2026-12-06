import pytest

from tests.support.factories import make_attachment, make_post
from tests.support.files import PNG, upload
from tests.support.posts import Member, assert_error


@pytest.mark.usefixtures("ctx")
def test_21st_upload_in_a_minute_is_429(alice: Member) -> None:
    posts = [make_post(alice.id) for _ in range(6)]
    for i in range(20):
        make_attachment(posts[i // 4], seconds_ago=30)
    res = upload(alice, posts[5], PNG)
    assert_error(res, 429, "rate_limited")
    assert 1 <= int(res.headers["Retry-After"]) <= 30


@pytest.mark.usefixtures("ctx")
def test_older_uploads_do_not_count(alice: Member) -> None:
    posts = [make_post(alice.id) for _ in range(6)]
    for i in range(20):
        make_attachment(posts[i // 4], seconds_ago=61)
    assert upload(alice, posts[5], PNG).status_code == 201


@pytest.mark.usefixtures("ctx")
def test_other_members_uploads_do_not_count(alice: Member, bob: Member) -> None:
    posts = [make_post(bob.id) for _ in range(5)]
    for i in range(20):
        make_attachment(posts[i // 4])
    assert upload(alice, make_post(alice.id), PNG).status_code == 201
