import { useMe } from "@/features/auth";
import { useBookmark } from "../hooks/use-bookmark";

interface SaveButtonProps {
  id: number;
  author: string;
  bookmarked_by_me: boolean;
}

/** Save or unsave a post. Shown to members on other members' posts only:
 *  not to a visitor, not on one's own post. */
export function SaveButton({ id, author, bookmarked_by_me }: SaveButtonProps) {
  const me = useMe();
  const { toggle, busy, message } = useBookmark(id, bookmarked_by_me);
  const name = me.data?.username;
  if (name === undefined || name.toLowerCase() === author.toLowerCase()) {
    return null;
  }
  return (
    <span>
      <button
        type="button"
        aria-pressed={bookmarked_by_me}
        aria-busy={busy}
        onClick={toggle}
      >
        {bookmarked_by_me ? "Saved" : "Save"}
      </button>
      {message ? <span role="alert">{message}</span> : null}
    </span>
  );
}
