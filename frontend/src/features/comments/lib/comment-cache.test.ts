import { describe, expect, it } from "vitest";
import type { Comment } from "../api/comment-schema";
import {
  appendToLastPage,
  withReplacedComment,
  withoutComment,
} from "./comment-cache";
import type { CommentPages } from "./comment-cache";

function comment(id: number): Comment {
  return {
    id,
    post_id: 1,
    author: { id: 2, username: "bo" },
    body: `c${id}`,
    created_at: "2026-12-06T10:00:00Z",
    edited_at: null,
  };
}

function pages(...lists: [number[], string | null][]): CommentPages {
  return {
    pages: lists.map(([ids, next_cursor]) => ({
      items: ids.map(comment),
      next_cursor,
    })),
    pageParams: lists.map(() => undefined),
  };
}

describe("appendToLastPage", () => {
  it("adds to the end of the last page when it has no cursor", () => {
    const data = pages([[1], "c"], [[2], null]);
    const out = appendToLastPage(data, comment(3));
    expect(out.shown).toBe(true);
    expect(out.data.pages[1]?.items.map((c) => c.id)).toEqual([2, 3]);
    expect(out.data.pages[0]).toBe(data.pages[0]);
  });

  it("does not add while more pages are to come", () => {
    const data = pages([[1], "c"]);
    const out = appendToLastPage(data, comment(3));
    expect(out).toEqual({ data, shown: false });
  });

  it("does not add to a list without pages", () => {
    const data = pages();
    expect(appendToLastPage(data, comment(3)).shown).toBe(false);
  });
});

describe("withoutComment", () => {
  it("removes the comment from whichever page has it", () => {
    const out = withoutComment(pages([[1, 2], "c"], [[3], null]), 3);
    expect(out.pages.map((p) => p.items.map((c) => c.id))).toEqual([
      [1, 2],
      [],
    ]);
  });

  it("leaves the list alone when the comment is not there", () => {
    const out = withoutComment(pages([[1], null]), 9);
    expect(out.pages[0]?.items.map((c) => c.id)).toEqual([1]);
  });
});

describe("withReplacedComment", () => {
  it("swaps the comment on whichever page it sits", () => {
    const data = pages([[1, 2], "c"], [[3], null]);
    const edited = { ...comment(3), body: "new", edited_at: "2026-12-07" };
    const out = withReplacedComment(data, edited);
    expect(out.pages[1]?.items).toEqual([edited]);
    expect(out.pages[0]?.items.map((c) => c.body)).toEqual(["c1", "c2"]);
  });

  it("changes nothing when the comment is not in the list", () => {
    const data = pages([[1], null]);
    const out = withReplacedComment(data, comment(9));
    expect(out.pages[0]?.items.map((c) => c.id)).toEqual([1]);
  });

  it("keeps the cursors", () => {
    const out = withReplacedComment(pages([[1], "c"]), comment(1));
    expect(out.pages[0]?.next_cursor).toBe("c");
  });
});
