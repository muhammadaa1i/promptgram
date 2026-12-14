import { Link } from "react-router";
import styles from "@/shared/components/notice.module.css";

export function EmptyFeed() {
  return (
    <section className={styles.notice}>
      <p>No posts yet</p>
      <Link to="/posts/new">New post</Link>
    </section>
  );
}
