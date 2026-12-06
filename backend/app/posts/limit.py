"""At most POSTS_PER_MINUTE new posts per member."""

from app.core.limits.write_events import enforce_event_limit

POSTS_PER_MINUTE = 10


def enforce_post_limit(author_id: int) -> None:
    enforce_event_limit(author_id, "post", POSTS_PER_MINUTE)
