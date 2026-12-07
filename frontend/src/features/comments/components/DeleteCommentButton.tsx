import { ConfirmDialog } from "@/shared/components/ConfirmDialog";
import { useDeleteCommentFlow } from "../hooks/use-delete-comment-flow";

interface DeleteCommentButtonProps {
  postId: number;
  commentId: number;
  author: string;
}

/** Delete one's own comment, after a question. */
export function DeleteCommentButton({
  postId,
  commentId,
  author,
}: DeleteCommentButtonProps) {
  const flow = useDeleteCommentFlow(postId, commentId);
  return (
    <>
      <button
        type="button"
        aria-label={`Delete comment by ${author}`}
        onClick={flow.ask}
      >
        Delete
      </button>
      <ConfirmDialog
        open={flow.step.kind === "asking"}
        title="Delete this comment?"
        confirmLabel="Delete"
        busy={flow.busy}
        error={flow.step.kind === "asking" ? flow.step.error : null}
        onConfirm={flow.confirm}
        onCancel={flow.cancel}
      />
    </>
  );
}
