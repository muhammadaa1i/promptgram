import { request } from "@/shared/api/client";
import { postPageSchema } from "@/features/posts";
import type { PostListPage } from "@/features/posts";

/** Posts whose title, prompt or model contain `q` (2-100 characters,
 *  trimmed by the caller): the feed, filtered. Newest first, 20 a page. */
export function searchPosts(
  q: string,
  cursor?: string,
  signal?: AbortSignal,
): Promise<PostListPage> {
  return request("GET", "/posts", postPageSchema, {
    query: { q, cursor },
    ...(signal ? { signal } : {}),
  });
}
