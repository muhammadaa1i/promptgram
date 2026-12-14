import { request } from "@/shared/api/client";
import { postPageSchema } from "@/features/posts";
import type { PostListPage } from "@/features/posts";

/** The posts the logged-in member saved, newest saved first, same shape as
 *  the feed. Only ever the member's own list. */
export function listSavedPosts(
  cursor?: string,
  signal?: AbortSignal,
): Promise<PostListPage> {
  return request("GET", "/me/bookmarks", postPageSchema, {
    query: { cursor },
    ...(signal ? { signal } : {}),
  });
}
