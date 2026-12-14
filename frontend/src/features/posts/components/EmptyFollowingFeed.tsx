import styles from "@/shared/components/notice.module.css";

export function EmptyFollowingFeed() {
  return (
    <section className={styles.notice}>
      <p>No posts from people you follow yet</p>
      <p>Follow members on their profiles to see their posts here.</p>
    </section>
  );
}
