import { useConfirmFlow } from "@/shared/hooks/use-confirm-flow";
import { deleteCommentMessage } from "../lib/comment-message";
import { useDeleteComment } from "./use-delete-comment";

/** Ask, delete once, close when it worked. */
export function useDeleteCommentFlow(postId: number, commentId: number) {
  const remove = useDeleteComment(postId);
  return useConfirmFlow(
    () => remove.mutateAsync(commentId),
    deleteCommentMessage,
  );
}
