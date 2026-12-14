import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api/errors";
import { commentsKey } from "@/shared/hooks/query-keys";
import { updateComment } from "../api/comments";
import { recordEdited } from "./record-comment-change";

/** PATCH a comment, then put the stored one in the cache. A 403 or 404 says
 *  the list on screen is out of date (not mine any more, or gone): it is
 *  read again, and the error goes on to the caller to tell the member. */
export function useUpdateComment(postId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: number; body: string }) => {
      try {
        const comment = await updateComment(id, body);
        recordEdited(queryClient, postId, comment);
      } catch (err) {
        if (err instanceof ApiError && [403, 404].includes(err.status)) {
          void queryClient.invalidateQueries({ queryKey: commentsKey(postId) });
        }
        throw err;
      }
    },
  });
}
