import pytest

from tests.support.factories import count_events, make_event, make_post
from tests.support.files import PNG, upload
from tests.support.posts import Member, assert_error


def _fill(member_id: int, seconds_ago: int, count: int = 20) -> None:
    for _ in range(count):
        make_event(member_id, "upload", seconds_ago=seconds_ago)


@pytest.mark.usefixtures("ctx")
def test_21st_upload_in_a_minute_is_429(alice: Member) -> None:
    _fill(alice.id, seconds_ago=30)
    res = upload(alice, make_post(alice.id), PNG)
    assert_error(res, 429, "rate_limited")
    assert 1 <= int(res.headers["Retry-After"]) <= 30


@pytest.mark.usefixtures("ctx")
def test_deleting_uploads_does_not_refund(alice: Member) -> None:
    post_id = make_post(alice.id)
    for _ in range(20):
        row = upload(alice, post_id, PNG).get_json()
        assert row is not None and "id" in row
        res = alice.send("DELETE", f"/api/v1/attachments/{row['id']}")
        assert res.status_code == 204
    assert_error(upload(alice, post_id, PNG), 429, "rate_limited")


@pytest.mark.usefixtures("ctx")
def test_older_uploads_do_not_count(alice: Member) -> None:
    _fill(alice.id, seconds_ago=61)
    assert upload(alice, make_post(alice.id), PNG).status_code == 201


@pytest.mark.usefixtures("ctx")
def test_other_kinds_do_not_count(alice: Member) -> None:
    for kind in ("comment", "post"):
        for _ in range(20):
            make_event(alice.id, kind, seconds_ago=1)
    assert upload(alice, make_post(alice.id), PNG).status_code == 201


@pytest.mark.usefixtures("ctx")
def test_other_members_uploads_do_not_count(alice: Member, bob: Member) -> None:
    _fill(bob.id, seconds_ago=1)
    assert upload(alice, make_post(alice.id), PNG).status_code == 201


@pytest.mark.usefixtures("ctx")
def test_failed_upload_records_no_event(alice: Member) -> None:
    post_id = make_post(alice.id)
    for _ in range(20):
        res = upload(alice, post_id, b"bad")
        assert_error(res, 415, "unsupported_file_type")
    assert upload(alice, post_id, PNG).status_code == 201


@pytest.mark.usefixtures("ctx")
def test_a_429_records_no_event(alice: Member) -> None:
    _fill(alice.id, seconds_ago=58)
    for _ in range(3):
        assert_error(
            upload(alice, make_post(alice.id), PNG), 429, "rate_limited"
        )
    assert count_events(alice.id, "upload") == 20
