import { ApiError } from "@/shared/api/errors";

interface CommentsErrorProps {
  error: unknown;
  onRetry: () => void;
}

/** The list could not be read: a gone post has nothing to retry. */
export function CommentsError({ error, onRetry }: CommentsErrorProps) {
  if (error instanceof ApiError && error.status === 404) {
    return <p role="alert">This post no longer exists</p>;
  }
  return (
    <div>
      <p role="alert">Could not load comments.</p>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
