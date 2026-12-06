import styles from "./PostSkeleton.module.css";

/** Grey shapes while one post loads. */
export function PostViewSkeleton() {
  return (
    <main data-testid="post-skeleton" role="status" aria-busy="true">
      <span className={styles.hidden}>Loading post…</span>
      <div className={styles.list} aria-hidden="true">
        <div className={`${styles.bar} ${styles.title}`} />
        <div className={`${styles.bar} ${styles.line}`} />
        <div className={`${styles.bar} ${styles.line}`} />
        <div className={`${styles.bar} ${styles.line}`} />
      </div>
    </main>
  );
}
