import { Link } from "react-router";
import type { Post } from "../api/post-schemas";
import { formatDate } from "@/shared/lib/format-date";
import styles from "./PostMeta.module.css";

/** Author, model and date of a post, for a card and for the post page. */
export function PostMeta({ post }: { post: Post }) {
  return (
    <p className={styles.meta}>
      <Link to={`/u/${post.author.username}`}>{post.author.username}</Link>
      {post.model !== null ? <span>{post.model}</span> : null}
      <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
      {post.edited ? <span>(edited)</span> : null}
    </p>
  );
}
