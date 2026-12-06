import type { Post } from "@/api/post-schemas";
import { PostCard } from "@/components/PostCard";
import styles from "./PostCardList.module.css";

export function PostCardList({ posts }: { posts: Post[] }) {
  return (
    <ul className={styles.list}>
      {posts.map((post) => (
        <li key={post.id}>
          <PostCard post={post} />
        </li>
      ))}
    </ul>
  );
}
