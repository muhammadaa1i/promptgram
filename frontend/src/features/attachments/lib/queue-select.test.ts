import { describe, expect, it } from "vitest";
import { makeAttachment } from "@/test/post-fixtures";
import { freeSlots, nextQueued } from "./queue-select";
import type { UploadItem } from "./upload-types";

const file = (name: string) => new File(["x"], name);
const item = (key: number, state: UploadItem["state"]): UploadItem => ({
  key,
  file: file(`f${key}.png`),
  state,
});
const queued = { status: "queued" } as const;

describe("nextQueued", () => {
  it("is the first queued file when nothing is uploading", () => {
    expect(nextQueued([item(1, queued), item(2, queued)])?.key).toBe(1);
  });

  it("is nothing while a file is uploading: one at a time", () => {
    expect(
      nextQueued([item(1, { status: "uploading" }), item(2, queued)]),
    ).toBeNull();
  });

  it("is nothing when no file waits", () => {
    expect(
      nextQueued([
        item(1, { status: "failed", message: "x", retryAfter: null }),
      ]),
    ).toBeNull();
    expect(nextQueued([])).toBeNull();
  });
});

describe("freeSlots", () => {
  it("counts files on the post and files still in the queue", () => {
    const items = [
      item(1, queued),
      item(2, { status: "uploading" }),
      item(3, { status: "failed", message: "x", retryAfter: null }),
    ];
    expect(freeSlots(0, items)).toBe(1);
    expect(freeSlots(1, items)).toBe(0);
  });

  it("does not count a done file twice (it is on the post now)", () => {
    const done = item(1, { status: "done", attachment: makeAttachment() });
    expect(freeSlots(1, [done])).toBe(3);
  });

  it("never goes below zero", () => {
    expect(freeSlots(9, [])).toBe(0);
  });
});
