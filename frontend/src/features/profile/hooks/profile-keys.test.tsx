import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { useProfile } from "./use-profile";
import { useUserPosts } from "./use-user-posts";
import { usePost } from "@/features/posts/hooks/use-post";
import { postKey, userKey, userPostsKey } from "@/shared/hooks/query-keys";
import { server } from "@/test/msw-server";
import { makePage, makePost } from "@/test/post-fixtures";
import { createQueryWrapper } from "@/test/query-wrapper";

const API = "/api/v1";

describe("reads", () => {
  it("usePost, useProfile and useUserPosts use their own keys", async () => {
    server.use(
      http.get(`${API}/posts/3`, () => HttpResponse.json(makePost({ id: 3 }))),
      http.get(`${API}/users/Anna`, () =>
        HttpResponse.json({
          username: "anna",
          created_at: "2026-12-06T10:00:00Z",
          post_count: 1,
          follower_count: 0,
          following_count: 0,
          followed_by_me: false,
        }),
      ),
      http.get(`${API}/users/Anna/posts`, () =>
        HttpResponse.json(makePage([makePost()])),
      ),
    );
    const { Wrapper, queryClient } = createQueryWrapper();
    const post = renderHook(() => usePost(3), { wrapper: Wrapper });
    const profile = renderHook(() => useProfile("Anna"), { wrapper: Wrapper });
    const posts = renderHook(() => useUserPosts("Anna"), { wrapper: Wrapper });
    await waitFor(() => expect(post.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(profile.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(posts.result.current.isSuccess).toBe(true));
    expect(queryClient.getQueryData(postKey(3))).toBeDefined();
    expect(queryClient.getQueryData(userKey("anna"))).toBeDefined();
    expect(queryClient.getQueryData(userPostsKey("anna"))).toBeDefined();
  });
});
