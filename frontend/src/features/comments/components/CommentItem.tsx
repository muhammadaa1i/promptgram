import { useState } from "react";
import { Link } from "react-router";
import { formatDate } from "@/shared/lib/format-date";
import type { Comment } from "../api/comment-schema";
import { useIsCommentAuthor } from "../hooks/use-is-comment-author";
import { CommentEdited } from "./CommentEdited";
import { DeleteCommentButton } from "./DeleteCommentButton";
import { EditCommentButton } from "./EditCommentButton";
import { EditCommentForm } from "./EditCommentForm";
import styles from "./CommentItem.module.css";

interface CommentItemProps {
  comment: Comment;
  /** an edit found the comment not the member's or gone (403, 404) */
  onStale: (message: string) => void;
}

/** One comment: author, date and the text, never read as markup. The
 *  author can change the text in place. */
export function CommentItem({ comment, onStale }: CommentItemProps) {
  const { username } = comment.author;
  const mine = useIsCommentAuthor(username);
  const [editing, setEditing] = useState(false);
  return (
    <li className={styles.item} aria-label={`Comment by ${username}`}>
      <p className={styles.meta}>
        <Link to={`/u/${username}`}>{username}</Link>
        <time dateTime={comment.created_at}>
          {formatDate(comment.created_at)}
        </time>
        <CommentEdited editedAt={comment.edited_at} />
      </p>
      {mine && editing ? (
        <EditCommentForm
          comment={comment}
          onSaved={() => setEditing(false)}
          onCancel={() => setEditing(false)}
          onStale={(message) => {
            setEditing(false);
            onStale(message);
          }}
        />
      ) : (
        <p className={styles.body}>{comment.body}</p>
      )}
      {mine && !editing ? (
        <div className={styles.actions}>
          <EditCommentButton
            author={username}
            onEdit={() => setEditing(true)}
          />
          <DeleteCommentButton
            postId={comment.post_id}
            commentId={comment.id}
            author={username}
          />
        </div>
      ) : null}
    </li>
  );
}
