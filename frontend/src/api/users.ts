import { request } from "@/api/client";
import { postPageSchema, profileSchema } from "@/api/post-schemas";
import type { PostPage, Profile } from "@/api/post-schemas";

const userPath = (username: string) => `/users/${encodeURIComponent(username)}`;

export function getProfile(
  username: string,
  signal?: AbortSignal,
): Promise<Profile> {
  return request("GET", userPath(username), profileSchema, {
    ...(signal ? { signal } : {}),
  });
}

/** One member's posts, newest first, same shape as the feed. */
export function listUserPosts(
  username: string,
  cursor?: string,
  signal?: AbortSignal,
): Promise<PostPage> {
  return request("GET", `${userPath(username)}/posts`, postPageSchema, {
    query: { cursor },
    ...(signal ? { signal } : {}),
  });
}
