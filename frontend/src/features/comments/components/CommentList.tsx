import type { Comment } from "../api/comment-schema";
import { CommentItem } from "./CommentItem";
import styles from "./CommentList.module.css";

interface CommentListProps {
  comments: Comment[];
  onStale: (message: string) => void;
}

export function CommentList({ comments, onStale }: CommentListProps) {
  return (
    <ul className={styles.list}>
      {comments.map((comment) => (
        <CommentItem key={comment.id} comment={comment} onStale={onStale} />
      ))}
    </ul>
  );
}
