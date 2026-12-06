import { ApiError } from "@/shared/api/errors";
import { useConfirmFlow } from "@/shared/hooks/use-confirm-flow";
import { deleteMessage } from "@/shared/lib/delete-message";
import { useDeleteAttachment } from "./use-delete-attachment";

/** Ask, send, close. A 404 means the file is already gone: that is done. */
export function useDeleteAttachmentFlow(postId: number, id: number) {
  const remove = useDeleteAttachment(postId, id);
  return useConfirmFlow(
    async () => {
      try {
        await remove.mutateAsync();
      } catch (err) {
        if (!(err instanceof ApiError && err.status === 404)) throw err;
      }
    },
    (err) => deleteMessage(err, "file", "files"),
  );
}
