import { useLike } from "../hooks/use-like";

interface LikeButtonProps {
  id: number;
  liked_by_me: boolean;
  like_count: number;
}

/** Like or unlike a post. The count itself is shown by the post, which
 *  changes with the cache; this button only toggles. */
export function LikeButton({ id, liked_by_me, like_count }: LikeButtonProps) {
  const { toggle, busy, message } = useLike({
    id,
    liked: liked_by_me,
    count: like_count,
  });
  return (
    <span>
      <button
        type="button"
        aria-pressed={liked_by_me}
        aria-busy={busy}
        onClick={toggle}
      >
        {liked_by_me ? "Liked" : "Like"}
      </button>
      {message ? <span role="alert">{message}</span> : null}
    </span>
  );
}
