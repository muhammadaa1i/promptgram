import { Link } from "react-router";
import type { Post } from "@/api/post-schemas";
import { formatDate } from "@/lib/format-date";
import styles from "./PostCard.module.css";

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** One post in a list: text is shown as stored, never as markup. */
export function PostCard({ post }: { post: Post }) {
  return (
    <article className={styles.card}>
      <h2 className={styles.title}>
        <Link to={`/posts/${post.id}`}>{post.title}</Link>
      </h2>
      <p className={styles.meta}>
        <Link to={`/u/${post.author.username}`}>{post.author.username}</Link>
        <span>{post.model}</span>
        <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
        {post.edited_at !== null ? <span>(edited)</span> : null}
      </p>
      <p className={styles.preview}>{post.prompt}</p>
      <p className={styles.counts}>
        <span>{count(post.like_count, "like")}</span>
        <span>{count(post.comment_count, "comment")}</span>
      </p>
    </article>
  );
}
