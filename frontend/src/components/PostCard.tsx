import { Link } from "react-router";
import type { Post } from "@/api/post-schemas";
import { PostCounts } from "@/components/PostCounts";
import { PostMeta } from "@/components/PostMeta";
import styles from "./PostCard.module.css";

/** One post in a list: text is shown as stored, never as markup. */
export function PostCard({ post }: { post: Post }) {
  return (
    <article className={styles.card}>
      <h2 className={styles.title}>
        <Link to={`/posts/${post.id}`}>{post.title}</Link>
      </h2>
      <PostMeta post={post} />
      <p className={styles.preview}>{post.prompt}</p>
      <PostCounts likes={post.like_count} comments={post.comment_count} />
    </article>
  );
}
