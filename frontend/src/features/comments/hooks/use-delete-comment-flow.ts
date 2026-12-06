import { useConfirmFlow } from "@/shared/hooks/use-confirm-flow";
import { deleteMessage } from "@/shared/lib/delete-message";
import { useDeleteComment } from "./use-delete-comment";

/** Ask, delete once, close when it worked. */
export function useDeleteCommentFlow(postId: number, commentId: number) {
  const remove = useDeleteComment(postId);
  return useConfirmFlow(
    () => remove.mutateAsync(commentId),
    (err) => deleteMessage(err, "comment", "comments"),
  );
}
