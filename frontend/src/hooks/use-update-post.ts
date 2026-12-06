import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updatePost } from "@/api/posts";
import type { PostPatch } from "@/api/posts";
import { postKey } from "@/shared/hooks/query-keys";
import { refreshPostLists } from "@/hooks/refresh-post-lists";

export function useUpdatePost(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: PostPatch) => updatePost(id, patch),
    onSuccess: (post) => {
      queryClient.setQueryData(postKey(post.id), post);
      void refreshPostLists(queryClient, post.author.username);
    },
  });
}
