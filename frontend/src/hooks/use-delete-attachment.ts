import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteAttachment } from "@/api/attachments";
import { ApiError } from "@/shared/api/errors";
import type { WithAttachments } from "@/attachments/with-attachments";
import { postKey } from "@/shared/hooks/query-keys";

/** Delete one attachment of a post. The file leaves the cached post at once;
 *  the post is read again to match the server (docs/frontend.md, sec. 4).
 *  A 404 means it is already gone, which is what the caller wanted. */
export function useDeleteAttachment(postId: number, id: number) {
  const queryClient = useQueryClient();
  const forget = () => {
    queryClient.setQueryData<WithAttachments>(postKey(postId), (post) =>
      post
        ? { ...post, attachments: post.attachments.filter((a) => a.id !== id) }
        : post,
    );
    void queryClient.invalidateQueries({ queryKey: postKey(postId) });
  };
  return useMutation({
    mutationFn: () => deleteAttachment(id),
    onSuccess: forget,
    onError: (err) => {
      if (err instanceof ApiError && err.status === 404) forget();
    },
  });
}
