import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api/errors";
import { deleteComment } from "../api/comments";
import { recordRemoved } from "./record-comment-change";

/** DELETE a comment, then take it out of the caches. A 404 means it is
 *  already gone, which is what the member wanted: same cleanup. */
export function useDeleteComment(postId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      try {
        await deleteComment(id);
      } catch (err) {
        if (!(err instanceof ApiError && err.status === 404)) throw err;
      }
      recordRemoved(queryClient, postId, id);
    },
  });
}
