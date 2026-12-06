from tests.support.files import PDF, PNG, upload
from tests.support.posts import BASE, Member


def test_post_lists_its_attachments_oldest_first(alice: Member) -> None:
    post_id = alice.create().get_json()["id"]
    first = upload(alice, post_id, PNG, "a.png").get_json()
    second = upload(alice, post_id, PDF, "b.pdf").get_json()
    body = alice.get(f"{BASE}/{post_id}").get_json()
    assert body["attachments"] == [first, second]


def test_feed_and_profile_show_attachments(alice: Member) -> None:
    with_file = alice.create().get_json()["id"]
    alice.create()
    attachment = upload(alice, with_file, PNG).get_json()
    for path in (BASE, "/api/v1/users/alice/posts"):
        items = alice.get(path).get_json()["items"]
        by_id = {item["id"]: item["attachments"] for item in items}
        assert by_id[with_file] == [attachment]
        assert [a for k, a in by_id.items() if k != with_file] == [[]]


def test_new_post_has_no_attachments(alice: Member) -> None:
    assert alice.create().get_json()["attachments"] == []
