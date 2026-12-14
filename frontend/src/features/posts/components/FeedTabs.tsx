import { Link } from "react-router";
import type { FeedScope } from "../lib/feed-scope";
import styles from "./FeedTabs.module.css";

/** Everyone's posts, or the members I follow. The tab is in the address
 *  so a reload or a shared link keeps it. */
export function FeedTabs({ scope }: { scope: FeedScope }) {
  return (
    <nav aria-label="Feed" className={styles.tabs}>
      <Link
        to="/"
        className={styles.tab}
        aria-current={scope === "all" ? "page" : undefined}
      >
        All
      </Link>
      <Link
        to="/?feed=following"
        className={styles.tab}
        aria-current={scope === "following" ? "page" : undefined}
      >
        Following
      </Link>
    </nav>
  );
}
