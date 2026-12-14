import type { InfiniteData } from "@tanstack/react-query";
import type { Comment, CommentPage } from "../api/comment-schema";

export type CommentPages = InfiniteData<CommentPage, string | undefined>;

/** Put a new comment at the end of the last loaded page, but only when that
 *  page really is the last one (no cursor): a comment belongs at the end of
 *  the whole list, so with more pages to come it is not shown. */
export function appendToLastPage(
  data: CommentPages,
  comment: Comment,
): { data: CommentPages; shown: boolean } {
  const last = data.pages.at(-1);
  if (!last || last.next_cursor !== null) return { data, shown: false };
  const pages = [
    ...data.pages.slice(0, -1),
    { ...last, items: [...last.items, comment] },
  ];
  return { data: { ...data, pages }, shown: true };
}

/** The list without the comment `id`, on whichever page it sits. */
export function withoutComment(data: CommentPages, id: number): CommentPages {
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      items: page.items.filter((item) => item.id !== id),
    })),
  };
}

/** The list with the comment swapped for its new version (same `id`), on
 *  whichever page it sits. The order and the pages stay as they were. */
export function withReplacedComment(
  data: CommentPages,
  comment: Comment,
): CommentPages {
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      items: page.items.map((item) =>
        item.id === comment.id ? comment : item,
      ),
    })),
  };
}
