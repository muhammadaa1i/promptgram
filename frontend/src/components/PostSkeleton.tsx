import styles from "./PostSkeleton.module.css";

/** Grey card shapes while a list of posts loads. */
export function PostSkeleton() {
  return (
    <div data-testid="feed-skeleton" role="status" aria-busy="true">
      <span className={styles.hidden}>Loading posts…</span>
      <div className={styles.list} aria-hidden="true">
        {[0, 1, 2].map((n) => (
          <div key={n} className={styles.card}>
            <div className={`${styles.bar} ${styles.title}`} />
            <div className={`${styles.bar} ${styles.line}`} />
            <div className={`${styles.bar} ${styles.line}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
