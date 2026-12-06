import type { LoadMoreState } from "@/hooks/load-more-state";

interface LoadMoreButtonProps {
  state: LoadMoreState;
  onClick: () => void;
}

/** "Load more" under a list; after a failed page, a message and "Try again". */
export function LoadMoreButton({ state, onClick }: LoadMoreButtonProps) {
  const failed = state === "failed";
  return (
    <div>
      {failed ? <p role="alert">Could not load more posts.</p> : null}
      <button type="button" onClick={onClick} disabled={state === "loading"}>
        {failed ? "Try again" : "Load more"}
      </button>
    </div>
  );
}
