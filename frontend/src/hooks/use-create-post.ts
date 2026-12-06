import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createPost } from "@/api/posts";
import { refreshPostLists } from "@/hooks/refresh-post-lists";
import { postKey } from "@/shared/hooks/query-keys";

/** The caller navigates to the new post with the data in `onSuccess`. */
export function useCreatePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPost,
    onSuccess: (post) => {
      queryClient.setQueryData(postKey(post.id), post);
      void refreshPostLists(queryClient, post.author.username);
    },
  });
}
