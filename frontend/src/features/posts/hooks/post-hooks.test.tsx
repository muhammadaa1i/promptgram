import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { useCreatePost } from "./use-create-post";
import { useDeletePost } from "./use-delete-post";
import { useFeed } from "./use-feed";
import {
  feedKey,
  postKey,
  userKey,
  userPostsKey,
} from "@/shared/hooks/query-keys";
import { usePost } from "./use-post";
import { useProfile } from "@/features/profile/hooks/use-profile";
import { useUpdatePost } from "./use-update-post";
import { useUserPosts } from "@/features/profile/hooks/use-user-posts";
import { allowWrites } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makePage, makePost } from "@/test/post-fixtures";
import { createQueryWrapper } from "@/test/query-wrapper";

const API = "/api/v1";

describe("useFeed", () => {
  it("loads page by page and stops at the last cursor", async () => {
    const cursors: (string | null)[] = [];
    server.use(
      http.get(`${API}/posts`, ({ request }) => {
        const cursor = new URL(request.url).searchParams.get("cursor");
        cursors.push(cursor);
        return HttpResponse.json(
          cursor
            ? makePage([makePost({ id: 1 })])
            : makePage([makePost({ id: 2 })], "next"),
        );
      }),
    );
    const { Wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useFeed(), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(true);
    await act(() => result.current.fetchNextPage());
    await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
    expect(result.current.hasNextPage).toBe(false);
    expect(cursors).toEqual([null, "next"]);
  });

  it("keeps loaded pages when the next page fails", async () => {
    let calls = 0;
    server.use(
      http.get(`${API}/posts`, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json(makePage([makePost()], "next"))
          : HttpResponse.json(
              { code: "internal_error", message: "x" },
              { status: 500 },
            );
      }),
    );
    const { Wrapper } = createQueryWrapper();
    const { result } = renderHook(() => useFeed(), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    await act(() => result.current.fetchNextPage());
    await waitFor(() => expect(result.current.isFetchNextPageError).toBe(true));
    expect(result.current.data?.pages).toHaveLength(1);
    expect(result.current.hasNextPage).toBe(true);
  });
});

describe("reads", () => {
  it("usePost, useProfile and useUserPosts use their own keys", async () => {
    server.use(
      http.get(`${API}/posts/3`, () => HttpResponse.json(makePost({ id: 3 }))),
      http.get(`${API}/users/Anna`, () =>
        HttpResponse.json({
          username: "anna",
          created_at: "2026-12-06T10:00:00Z",
          post_count: 1,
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

  it("usePost exposes a 404 as an error", async () => {
    server.use(
      http.get(`${API}/posts/8`, () =>
        HttpResponse.json({ code: "not_found", message: "x" }, { status: 404 }),
      ),
    );
    const { Wrapper } = createQueryWrapper();
    const { result } = renderHook(() => usePost(8), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ status: 404 });
  });
});

describe("mutations and the cache", () => {
  function seed(
    queryClient: ReturnType<typeof createQueryWrapper>["queryClient"],
  ) {
    queryClient.setQueryData(feedKey, { pages: [], pageParams: [] });
    queryClient.setQueryData(userPostsKey("anna"), {
      pages: [],
      pageParams: [],
    });
    queryClient.setQueryData(userKey("anna"), { post_count: 1 });
  }

  it("create: sets the post, marks feed, author posts and profile stale", async () => {
    allowWrites();
    server.use(
      http.post(`${API}/posts`, () =>
        HttpResponse.json(makePost({ id: 5 }), { status: 201 }),
      ),
    );
    const { Wrapper, queryClient } = createQueryWrapper();
    seed(queryClient);
    const { result } = renderHook(() => useCreatePost(), { wrapper: Wrapper });
    await act(() =>
      result.current.mutateAsync({ title: "t", prompt: "p", model: "m" }),
    );
    expect(queryClient.getQueryData(postKey(5))).toMatchObject({ id: 5 });
    expect(queryClient.getQueryState(feedKey)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(userPostsKey("anna"))?.isInvalidated).toBe(
      true,
    );
    expect(queryClient.getQueryState(userKey("anna"))?.isInvalidated).toBe(
      true,
    );
  });

  it("update: replaces the cached post and sends only the patch", async () => {
    allowWrites();
    let sent: unknown = null;
    server.use(
      http.patch(`${API}/posts/5`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(makePost({ id: 5, title: "new" }));
      }),
    );
    const { Wrapper, queryClient } = createQueryWrapper();
    seed(queryClient);
    queryClient.setQueryData(postKey(5), makePost({ id: 5 }));
    const { result } = renderHook(() => useUpdatePost(5), { wrapper: Wrapper });
    await act(() => result.current.mutateAsync({ title: "new" }));
    expect(sent).toEqual({ title: "new" });
    expect(queryClient.getQueryData(postKey(5))).toMatchObject({
      title: "new",
    });
    expect(queryClient.getQueryState(feedKey)?.isInvalidated).toBe(true);
  });

  it("delete: removes the post and marks the lists stale", async () => {
    allowWrites();
    server.use(
      http.delete(
        `${API}/posts/5`,
        () => new HttpResponse(null, { status: 204 }),
      ),
    );
    const { Wrapper, queryClient } = createQueryWrapper();
    seed(queryClient);
    queryClient.setQueryData(postKey(5), makePost({ id: 5 }));
    const { result } = renderHook(() => useDeletePost(5, "anna"), {
      wrapper: Wrapper,
    });
    await act(() => result.current.mutateAsync());
    expect(queryClient.getQueryData(postKey(5))).toBeUndefined();
    expect(queryClient.getQueryState(feedKey)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(userKey("anna"))?.isInvalidated).toBe(
      true,
    );
  });

  it("delete: a 404 means it is already gone, so the cache is cleaned", async () => {
    allowWrites();
    server.use(
      http.delete(`${API}/posts/5`, () =>
        HttpResponse.json(
          { code: "not_found", message: "gone" },
          { status: 404 },
        ),
      ),
    );
    const { Wrapper, queryClient } = createQueryWrapper();
    seed(queryClient);
    queryClient.setQueryData(postKey(5), makePost({ id: 5 }));
    const { result } = renderHook(() => useDeletePost(5, "anna"), {
      wrapper: Wrapper,
    });
    await act(() => result.current.mutateAsync().catch(() => undefined));
    expect(queryClient.getQueryData(postKey(5))).toBeUndefined();
    expect(queryClient.getQueryState(feedKey)?.isInvalidated).toBe(true);
  });

  it("a failed delete leaves the cache alone", async () => {
    allowWrites();
    server.use(
      http.delete(`${API}/posts/5`, () =>
        HttpResponse.json(
          { code: "forbidden", message: "no" },
          { status: 403 },
        ),
      ),
    );
    const { Wrapper, queryClient } = createQueryWrapper();
    seed(queryClient);
    queryClient.setQueryData(postKey(5), makePost({ id: 5 }));
    const { result } = renderHook(() => useDeletePost(5, "anna"), {
      wrapper: Wrapper,
    });
    await act(() => result.current.mutateAsync().catch(() => undefined));
    expect(queryClient.getQueryData(postKey(5))).toBeDefined();
    expect(queryClient.getQueryState(feedKey)?.isInvalidated).toBe(false);
  });
});
