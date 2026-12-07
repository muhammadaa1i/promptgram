import styles from "./PostCounts.module.css";

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function PostCounts({
  likes,
  comments,
}: {
  likes: number;
  comments: number;
}) {
  return (
    <p className={styles.counts}>
      <span>{count(likes, "like")}</span>
      <span>{count(comments, "comment")}</span>
    </p>
  );
}
