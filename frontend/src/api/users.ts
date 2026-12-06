import { request } from "@/shared/api/client";
import { postPageSchema } from "@/features/posts";
import { profileSchema } from "@/api/profile-schema";
import type { PostListPage } from "@/features/posts";
import type { Profile } from "@/api/profile-schema";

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
): Promise<PostListPage> {
  return request("GET", `${userPath(username)}/posts`, postPageSchema, {
    query: { cursor },
    ...(signal ? { signal } : {}),
  });
}
