import styles from "@/features/posts/components/PostSkeleton.module.css";

/** Grey shapes while a profile loads (the posts have their own skeleton). */
export function ProfileSkeleton() {
  return (
    <main>
      <div data-testid="profile-skeleton" role="status" aria-busy="true">
        <span className={styles.hidden}>Loading profile…</span>
        <div className={styles.list} aria-hidden="true">
          <div className={`${styles.bar} ${styles.title}`} />
          <div className={`${styles.bar} ${styles.line}`} />
        </div>
      </div>
    </main>
  );
}
