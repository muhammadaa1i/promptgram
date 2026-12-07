import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addComment } from "../api/comments";
import { recordAdded } from "./record-comment-change";

/** POST a comment, then put it in the caches. The answer says whether the
 *  comment is on screen ("shown") or on a page not loaded yet ("later"). */
export function useAddComment(postId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) => {
      const comment = await addComment(postId, body);
      return recordAdded(queryClient, postId, comment);
    },
  });
}
