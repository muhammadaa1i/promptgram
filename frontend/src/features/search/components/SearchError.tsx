interface SearchErrorProps {
  message: string;
  onRetry: () => void;
}

/** A search that failed, with the reason and a way to try again. */
export function SearchError({ message, onRetry }: SearchErrorProps) {
  return (
    <section>
      <p role="alert">{message}</p>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </section>
  );
}
