import type { QueryClient } from "@tanstack/react-query";
import { postKey } from "@/shared/hooks/query-keys";

// One place that keeps a post's counts the same everywhere it is cached:
// the post page, the feed pages and the profile post pages (docs section 4).

/** The part of a post these helpers read; the real Post type has more. */
export type CountedPost = {
  id: number;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
  /** not every list has it; patched when a post is saved or unsaved */
  bookmarked_by_me?: boolean;
};

type Patch = Partial<Omit<CountedPost, "id">>;
type PatchSource = Patch | ((post: CountedPost) => Patch);

type Key = readonly unknown[];
const isFeed = (key: Key) => key[0] === "feed";
const isUserPosts = (key: Key) =>
  key[0] === "user" && key.length === 3 && key[2] === "posts";
const isSaved = (key: Key) => key[0] === "bookmarks";
const isPostList = (key: Key) =>
  isFeed(key) || isUserPosts(key) || isSaved(key);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCounted(value: unknown): value is CountedPost {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    typeof value.like_count === "number" &&
    typeof value.comment_count === "number" &&
    typeof value.liked_by_me === "boolean"
  );
}

function patchItem(item: unknown, id: number, source: PatchSource): unknown {
  if (!isCounted(item) || item.id !== id) return item;
  const patch = typeof source === "function" ? source(item) : source;
  return { ...item, ...patch };
}

function patchPage(page: unknown, id: number, source: PatchSource): unknown {
  if (!isRecord(page) || !Array.isArray(page.items)) return page;
  const items: unknown[] = page.items;
  return { ...page, items: items.map((i) => patchItem(i, id, source)) };
}

function patchPages(data: unknown, id: number, source: PatchSource): unknown {
  if (!isRecord(data) || !Array.isArray(data.pages)) return data;
  const pages: unknown[] = data.pages;
  return { ...data, pages: pages.map((p) => patchPage(p, id, source)) };
}

/** Stop reads in flight that could bring back an older count. */
export async function cancelPostQueries(
  queryClient: QueryClient,
  id: number,
): Promise<void> {
  const key = postKey(id);
  await queryClient.cancelQueries({
    predicate: (query) =>
      isPostList(query.queryKey) ||
      (query.queryKey[0] === key[0] && query.queryKey[1] === id),
  });
}

/** Change the counts of one post in the post page and in every cached list. */
export function patchPost(
  queryClient: QueryClient,
  id: number,
  source: PatchSource,
): void {
  queryClient.setQueryData(postKey(id), (old: unknown) =>
    patchItem(old, id, source),
  );
  queryClient.setQueriesData(
    { predicate: (query) => isPostList(query.queryKey) },
    (old: unknown) => patchPages(old, id, source),
  );
}

/** Lists refetch on the next visit; nothing is fetched right now. */
export function markPostListsStale(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({
    predicate: (query) => isPostList(query.queryKey),
    refetchType: "none",
  });
}
