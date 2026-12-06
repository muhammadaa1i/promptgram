import { request, requestVoid } from "@/shared/api/client";
import { postPageSchema, postSchema } from "@/api/post-schemas";
import type { Post, PostPage } from "@/api/post-schemas";

/** Body of POST /posts. `notes` "" or omitted = none. */
export interface PostInput {
  title: string;
  prompt: string;
  model: string;
  notes?: string;
}

/** Body of PATCH /posts/{id}: any subset, at least one field. */
export type PostPatch = Partial<PostInput>;

/** The feed: all members' posts, newest first, 20 per page. */
export function listPosts(
  cursor?: string,
  signal?: AbortSignal,
): Promise<PostPage> {
  return request("GET", "/posts", postPageSchema, {
    query: { cursor },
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
