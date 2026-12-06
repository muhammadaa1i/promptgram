import { useNavigate } from "react-router";
import { ApiError } from "@/shared/api/errors";
import { useConfirmFlow } from "@/shared/hooks/use-confirm-flow";
import { deleteMessage } from "@/shared/lib/delete-message";
import { useDeletePost } from "./use-delete-post";

/** Ask, send, then leave for the feed. A 404 means the post is already
 *  gone, so the member leaves all the same. */
export function useDeleteFlow(id: number, author: string) {
  const navigate = useNavigate();
  const remove = useDeletePost(id, author);
  return useConfirmFlow(
    async () => {
      try {
        await remove.mutateAsync();
      } catch (err) {
        if (!(err instanceof ApiError && err.status === 404)) throw err;
      }
      await navigate("/", { replace: true });
    },
    (err) => deleteMessage(err, "post", "posts"),
  );
}
