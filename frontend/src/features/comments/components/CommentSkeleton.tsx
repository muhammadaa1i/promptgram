import styles from "./CommentSkeleton.module.css";

/** Grey comment shapes while the first page loads. */
export function CommentSkeleton() {
  return (
    <div data-testid="comments-skeleton" role="status" aria-busy="true">
      <span className={styles.hidden}>Loading comments…</span>
      <div className={styles.list} aria-hidden="true">
        {[0, 1].map((n) => (
          <div key={n} className={styles.item}>
            <div className={`${styles.bar} ${styles.meta}`} />
            <div className={`${styles.bar} ${styles.line}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
