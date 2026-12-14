import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import {
  feedKey,
  followingFeedKey,
  postKey,
  savedKey,
  userKey,
  userPostsKey,
} from "@/shared/hooks/query-keys";
import {
  cancelPostQueries,
  markPostListsStale,
  patchPost,
  type CountedPost,
} from "./post-cache";

function post(id: number, over: Partial<CountedPost> = {}) {
  return {
    id,
    title: `Post ${id}`,
    like_count: 2,
    comment_count: 1,
    liked_by_me: false,
    ...over,
  };
}

function pages(...ids: number[][]) {
  return {
    pages: ids.map((list) => ({
      items: list.map((id) => post(id)),
      next_cursor: null,
    })),
    pageParams: ids.map(() => undefined),
  };
}

function newClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

describe("patchPost", () => {
  it("patches the following feed pages too", () => {
    const qc = newClient();
    qc.setQueryData(followingFeedKey, pages([1, 2]));

    patchPost(qc, 1, { liked_by_me: true });

    const found = qc.getQueryData<ReturnType<typeof pages>>(followingFeedKey);
    expect(found?.pages[0]?.items[0]).toMatchObject({ liked_by_me: true });
  });

  it("patches the saved list and the bookmark flag", () => {
    const qc = newClient();
    qc.setQueryData(postKey(1), post(1, { bookmarked_by_me: false }));
    qc.setQueryData(savedKey, pages([1, 2]));

    patchPost(qc, 1, { bookmarked_by_me: true });

    expect(qc.getQueryData(postKey(1))).toMatchObject({
      bookmarked_by_me: true,
    });
    const saved = qc.getQueryData<ReturnType<typeof pages>>(savedKey);
    expect(saved?.pages[0]?.items[0]).toMatchObject({ bookmarked_by_me: true });
    expect(saved?.pages[0]?.items[1]).toEqual(post(2));
  });

  it("patches the post, the feed pages and the user posts pages", () => {
    const qc = newClient();
    qc.setQueryData(postKey(1), post(1));
    qc.setQueryData(feedKey, pages([1, 2], [3, 1]));
    qc.setQueryData(userPostsKey("Anna"), pages([1]));

    patchPost(qc, 1, { liked_by_me: true, like_count: 3 });

    const want = { liked_by_me: true, like_count: 3 };
    expect(qc.getQueryData(postKey(1))).toMatchObject(want);
    const feed = qc.getQueryData<ReturnType<typeof pages>>(feedKey);
    expect(feed?.pages[0]?.items[0]).toMatchObject(want);
    expect(feed?.pages[1]?.items[1]).toMatchObject(want);
    const mine = qc.getQueryData<ReturnType<typeof pages>>(
      userPostsKey("anna"),
    );
    expect(mine?.pages[0]?.items[0]).toMatchObject(want);
  });

  it("leaves other posts and other fields alone", () => {
    const qc = newClient();
    qc.setQueryData(feedKey, pages([1, 2]));

    patchPost(qc, 1, { like_count: 9 });

    const feed = qc.getQueryData<ReturnType<typeof pages>>(feedKey);
    expect(feed?.pages[0]?.items[0]).toMatchObject({
      title: "Post 1",
      comment_count: 1,
      like_count: 9,
    });
    expect(feed?.pages[0]?.items[1]).toEqual(post(2));
  });

  it("does not touch the profile entry of a user", () => {
    const qc = newClient();
    const profile = { username: "anna", id: 1, like_count: 5 };
    qc.setQueryData(userKey("anna"), profile);

    patchPost(qc, 1, { like_count: 9 });

    expect(qc.getQueryData(userKey("anna"))).toBe(profile);
  });

  it("takes a function that sees the current post", () => {
    const qc = newClient();
    qc.setQueryData(postKey(1), post(1, { comment_count: 4 }));
    qc.setQueryData(feedKey, pages([1]));

    patchPost(qc, 1, (p) => ({ comment_count: p.comment_count + 1 }));

    expect(qc.getQueryData(postKey(1))).toMatchObject({ comment_count: 5 });
    const feed = qc.getQueryData<ReturnType<typeof pages>>(feedKey);
    expect(feed?.pages[0]?.items[0]).toMatchObject({ comment_count: 2 });
  });

  it("does nothing when nothing is cached", () => {
    const qc = newClient();
    patchPost(qc, 1, { like_count: 1 });
    expect(qc.getQueryCache().getAll()).toHaveLength(0);
  });

  it("ignores cached data of an unexpected shape", () => {
    const qc = newClient();
    qc.setQueryData(postKey(1), "oops");
    qc.setQueryData(feedKey, { pages: ["x", { items: "y" }] });
    expect(() => patchPost(qc, 1, { like_count: 1 })).not.toThrow();
    expect(qc.getQueryData(postKey(1))).toBe("oops");
  });
});

describe("cancelPostQueries", () => {
  it("cancels reads of the post, the feed and user posts", async () => {
    const qc = newClient();
    const keys = [postKey(1), feedKey, userPostsKey("anna")];
    const reads = keys.map((queryKey) => {
      const run = qc.fetchQuery({
        queryKey,
        queryFn: () => new Promise<never>(() => undefined),
      });
      return run.catch(() => undefined);
    });
    await Promise.resolve();

    await cancelPostQueries(qc, 1);

    for (const key of keys) {
      expect(qc.getQueryState(key)?.fetchStatus).toBe("idle");
    }
    await Promise.all(reads);
  });

  it("leaves the read of another post running", async () => {
    const qc = newClient();
    void qc
      .fetchQuery({
        queryKey: postKey(2),
        queryFn: () => new Promise<never>(() => undefined),
      })
      .catch(() => undefined);
    await Promise.resolve();

    await cancelPostQueries(qc, 1);

    expect(qc.getQueryState(postKey(2))?.fetchStatus).toBe("fetching");
  });
});

describe("markPostListsStale", () => {
  it("marks the feed and user posts stale without a refetch", async () => {
    const qc = newClient();
    const queryFn = vi.fn(() => Promise.resolve(pages([1])));
    const keys = [feedKey, userPostsKey("anna")];
    const stops = keys.map((queryKey) =>
      new QueryObserver(qc, { queryKey, queryFn }).subscribe(() => undefined),
    );
    await vi.waitFor(() => {
      for (const key of keys) {
        expect(qc.getQueryState(key)?.status).toBe("success");
      }
    });

    await markPostListsStale(qc);

    expect(queryFn).toHaveBeenCalledTimes(2);
    for (const key of keys) {
      expect(qc.getQueryState(key)?.isInvalidated).toBe(true);
    }
    stops.forEach((stop) => stop());
  });

  it("leaves the post and the profile alone", async () => {
    const qc = newClient();
    qc.setQueryData(postKey(1), post(1));
    qc.setQueryData(userKey("anna"), { username: "anna" });

    await markPostListsStale(qc);

    expect(qc.getQueryState(postKey(1))?.isInvalidated).toBe(false);
    expect(qc.getQueryState(userKey("anna"))?.isInvalidated).toBe(false);
  });
});
