import { Link } from "react-router";
import { formatDate } from "@/shared/lib/format-date";
import type { Comment } from "../api/comment-schema";
import styles from "./CommentItem.module.css";

/** One comment: author, date and the text, never read as markup. */
export function CommentItem({ comment }: { comment: Comment }) {
  const { username } = comment.author;
  return (
    <li className={styles.item} aria-label={`Comment by ${username}`}>
      <p className={styles.meta}>
        <Link to={`/u/${username}`}>{username}</Link>
        <time dateTime={comment.created_at}>
          {formatDate(comment.created_at)}
        </time>
      </p>
      <p className={styles.body}>{comment.body}</p>
    </li>
  );
}
