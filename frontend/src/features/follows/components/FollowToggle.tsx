import { useFollow } from "../hooks/use-follow";

interface FollowToggleProps {
  username: string;
  followed_by_me: boolean;
  follower_count: number;
}

export function FollowToggle(props: FollowToggleProps) {
  const { toggle, busy, message } = useFollow({
    username: props.username,
    followed: props.followed_by_me,
    count: props.follower_count,
  });
  return (
    <span>
      <button
        type="button"
        aria-pressed={props.followed_by_me}
        aria-busy={busy}
        onClick={toggle}
      >
        {props.followed_by_me ? "Following" : "Follow"}
      </button>
      {message ? <span role="alert">{message}</span> : null}
    </span>
  );
}
