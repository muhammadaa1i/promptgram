interface ErrorStateProps {
  message?: string;
  onRetry: () => void;
}

export function ErrorState({
  message = "Something went wrong. Check your connection and try again.",
  onRetry,
}: ErrorStateProps) {
  return (
    <main>
      <p role="alert">{message}</p>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </main>
  );
}
