import { describe, expect, it } from "vitest";
import { pageItems } from "./page-items";

describe("pageItems", () => {
  it("is empty before anything is loaded", () => {
    expect(pageItems(undefined)).toEqual([]);
  });

  it("joins the items of every page, in order", () => {
    const data = { pages: [{ items: [1, 2] }, { items: [] }, { items: [3] }] };
    expect(pageItems(data)).toEqual([1, 2, 3]);
  });
});
