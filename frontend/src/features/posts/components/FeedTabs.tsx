import { Link } from "react-router";
import type { FeedScope } from "../lib/feed-scope";

/** Everyone's posts, or the members I follow. The tab is in the address
 *  so a reload or a shared link keeps it. */
export function FeedTabs({ scope }: { scope: FeedScope }) {
  return (
    <nav aria-label="Feed">
      <Link to="/" aria-current={scope === "all" ? "page" : undefined}>
        All
      </Link>{" "}
      <Link
        to="/?feed=following"
        aria-current={scope === "following" ? "page" : undefined}
      >
        Following
      </Link>
    </nav>
  );
}
