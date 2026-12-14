import { request, requestVoid } from "@/shared/api/client";
import { postPageSchema, postSchema } from "./post-schemas";
import type { Post, PostPage } from "./post-schemas";

/** Body of POST /posts. `description` and `model` are optional: left
 *  out = none. On PATCH, model "" clears it; left out keeps it. */
export interface PostInput {
  title: string;
  prompt: string;
  model?: string;
  description?: string;
}

/** Body of PATCH /posts/{id}: any subset, at least one field. */
export type PostPatch = Partial<PostInput>;

/** The feed: all members' posts, newest first, 20 per page. With
 *  `following`, only the posts of the members I follow. */
export function listPosts(
  cursor?: string,
  signal?: AbortSignal,
  following = false,
): Promise<PostPage> {
  return request("GET", "/posts", postPageSchema, {
    query: { cursor, following: following ? "1" : undefined },
    ...(signal ? { signal } : {}),
  });
}

export function getPost(id: number, signal?: AbortSignal): Promise<Post> {
  return request("GET", `/posts/${id}`, postSchema, {
    ...(signal ? { signal } : {}),
  });
}

export function createPost(body: PostInput): Promise<Post> {
  return request("POST", "/posts", postSchema, { body });
}

export function updatePost(id: number, body: PostPatch): Promise<Post> {
  return request("PATCH", `/posts/${id}`, postSchema, { body });
}

export function deletePost(id: number): Promise<void> {
  return requestVoid("DELETE", `/posts/${id}`);
}
