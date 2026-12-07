import type { QueryClient } from "@tanstack/react-query";
import { postKey } from "@/shared/hooks/query-keys";
import type { Attachment } from "../api/attachment-schema";
import type { WithAttachments } from "../lib/with-attachments";

/** A file went up: show it on the cached post at once, then read the post
 *  again to match the server (docs/frontend.md, sec. 4). */
export function recordUploaded(
  queryClient: QueryClient,
  postId: number,
  attachment: Attachment,
): void {
  queryClient.setQueryData<WithAttachments>(postKey(postId), (post) =>
    post && !post.attachments.some((a) => a.id === attachment.id)
      ? { ...post, attachments: [...post.attachments, attachment] }
      : post,
  );
  void queryClient.invalidateQueries({ queryKey: postKey(postId) });
}
