import type { Comment } from "../api/comment-schema";
import { CommentItem } from "./CommentItem";
import styles from "./CommentList.module.css";

export function CommentList({ comments }: { comments: Comment[] }) {
  return (
    <ul className={styles.list}>
      {comments.map((comment) => (
        <CommentItem key={comment.id} comment={comment} />
      ))}
    </ul>
  );
}
