import { Link } from "react-router";

interface NotFoundStateProps {
  /** What is missing, e.g. "post". */
  what: string;
}

/** A missing post or user: the URL stays, the page says what happened. */
export function NotFoundState({ what }: NotFoundStateProps) {
  return (
    <main>
      <h1>Not found</h1>
      <p>This {what} does not exist or was removed</p>
      <Link to="/">Back to the feed</Link>
    </main>
  );
}
