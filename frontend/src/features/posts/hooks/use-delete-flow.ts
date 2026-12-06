import { useRef } from "react";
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
  // once the post is gone the screen is being left: a late second click
  // must not send again
  const leaving = useRef(false);
  return useConfirmFlow(
    async () => {
      if (leaving.current) return;
      try {
        await remove.mutateAsync();
      } catch (err) {
        if (!(err instanceof ApiError && err.status === 404)) throw err;
      }
      leaving.current = true;
      await navigate("/", { replace: true });
    },
    (err) => deleteMessage(err, "post", "posts"),
  );
}
