import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deletePost } from "@/api/posts";
import { postKey } from "@/hooks/query-keys";
import { refreshPostLists } from "@/hooks/refresh-post-lists";

/** `author` is the post's author, to refresh his lists. */
export function useDeletePost(id: number, author: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deletePost(id),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: postKey(id) });
      void refreshPostLists(queryClient, author);
    },
  });
}
