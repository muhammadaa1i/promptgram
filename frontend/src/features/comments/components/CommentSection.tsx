import { ApiError } from "@/shared/api/errors";
import { MorePages } from "@/shared/components/MorePages";
import { pageItems } from "@/shared/lib/page-items";
import { useComments } from "../hooks/use-comments";
import { CommentForm } from "./CommentForm";
import { CommentList } from "./CommentList";
import { CommentSkeleton } from "./CommentSkeleton";
import { CommentsEmpty } from "./CommentsEmpty";
import { CommentsError } from "./CommentsError";
import styles from "./CommentSection.module.css";

/** The comments of one post, oldest first, with Load more. */
export function CommentSection({ postId }: { postId: number }) {
  const comments = useComments(postId);
  const gone =
    comments.error instanceof ApiError && comments.error.status === 404;
  const items = pageItems(comments.data);
  return (
    <section aria-labelledby="comments-heading">
      <h2 id="comments-heading" className={styles.heading}>
        Comments
      </h2>
      {gone ? null : <CommentForm postId={postId} />}
      {comments.isPending ? <CommentSkeleton /> : null}
      {comments.isError && !comments.data ? (
        <CommentsError
          error={comments.error}
          onRetry={() => void comments.refetch()}
        />
      ) : null}
      {comments.data && items.length === 0 && !comments.hasNextPage ? (
        <CommentsEmpty />
      ) : null}
      {items.length > 0 ? <CommentList comments={items} /> : null}
      <MorePages query={comments} what="comments" />
    </section>
  );
}
