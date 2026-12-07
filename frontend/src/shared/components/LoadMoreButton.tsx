import type { LoadMoreState } from "../lib/load-more-state";

interface LoadMoreButtonProps {
  state: LoadMoreState;
  onClick: () => void;
  /** What the list holds, for the failure text. */
  what?: string;
}

/** "Load more" under a list; after a failed page, a message and "Try again". */
export function LoadMoreButton({
  state,
  onClick,
  what = "posts",
}: LoadMoreButtonProps) {
  const failed = state === "failed";
  return (
    <div>
      {failed ? <p role="alert">Could not load more {what}.</p> : null}
      <button type="button" onClick={onClick} disabled={state === "loading"}>
        {failed ? "Try again" : "Load more"}
      </button>
    </div>
  );
}
