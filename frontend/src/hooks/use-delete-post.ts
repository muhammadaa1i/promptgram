import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deletePost } from "@/api/posts";
import { ApiError } from "@/shared/api/errors";
import { postKey } from "@/shared/hooks/query-keys";
import { refreshPostLists } from "@/hooks/refresh-post-lists";

/** `author` is the post's author, to refresh his lists. A 404 means the
 *  post is already gone, which is what the caller wanted: same cleanup. */
export function useDeletePost(id: number, author: string) {
  const queryClient = useQueryClient();
  const forget = () => {
    queryClient.removeQueries({ queryKey: postKey(id) });
    void refreshPostLists(queryClient, author);
  };
  return useMutation({
    mutationFn: () => deletePost(id),
    onSuccess: forget,
    onError: (err) => {
      if (err instanceof ApiError && err.status === 404) forget();
    },
  });
}
