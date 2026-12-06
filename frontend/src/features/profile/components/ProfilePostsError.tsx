/** The posts of a member could not load; the header above stays. */
export function ProfilePostsError({ onRetry }: { onRetry: () => void }) {
  return (
    <div>
      <p role="alert">Could not load the posts. Check your connection.</p>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
