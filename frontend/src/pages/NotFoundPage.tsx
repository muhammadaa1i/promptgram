import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <main>
      <h1>Page not found</h1>
      <p>This page does not exist or was removed.</p>
      <Link to="/">Back to the feed</Link>
    </main>
  );
}
