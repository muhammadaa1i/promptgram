import { describe, expect, it } from "vitest";
import { makeAttachment } from "@/test/post-fixtures";
import { queueReducer } from "./queue-reducer";
import type { UploadItem } from "./upload-types";

const file = (name: string) => new File(["x"], name);
const item = (key: number, state: UploadItem["state"]): UploadItem => ({
  key,
  file: file(`f${key}.png`),
  state,
});
const queued = { status: "queued" } as const;

describe("queueReducer", () => {
  it("adds new files as queued, after the old ones", () => {
    const old = item(1, queued);
    const added = [item(2, queued), item(3, queued)];
    expect(queueReducer([old], { type: "add", items: added })).toEqual([
      old,
      ...added,
    ]);
  });

  it("start: queued -> uploading, and only that file", () => {
    const next = queueReducer([item(1, queued), item(2, queued)], {
      type: "start",
      key: 2,
    });
    expect(next.map((i) => i.state.status)).toEqual(["queued", "uploading"]);
  });

  it("done keeps the attachment the server made", () => {
    const attachment = makeAttachment({ id: 8 });
    const next = queueReducer([item(1, { status: "uploading" })], {
      type: "done",
      key: 1,
      attachment,
    });
    expect(next[0]?.state).toEqual({ status: "done", attachment });
  });

  it("fail keeps the file and the reason", () => {
    const next = queueReducer([item(1, { status: "uploading" })], {
      type: "fail",
      key: 1,
      message: "nope",
      retryAfter: 5,
    });
    expect(next[0]?.state).toEqual({
      status: "failed",
      message: "nope",
      retryAfter: 5,
    });
  });

  it("retry sends a failed file to the back of the line", () => {
    const failed = item(1, {
      status: "failed",
      message: "x",
      retryAfter: null,
    });
    const other = item(2, queued);
    const next = queueReducer([failed, other], { type: "retry", key: 1 });
    expect(next.map((i) => i.key)).toEqual([2, 1]);
    expect(next[1]?.state).toEqual(queued);
  });

  it("retry leaves a file that did not fail alone", () => {
    const items = [item(1, queued), item(2, { status: "uploading" })];
    expect(queueReducer(items, { type: "retry", key: 2 })).toBe(items);
    expect(queueReducer(items, { type: "retry", key: 99 })).toBe(items);
  });

  it("remove drops one file and keeps the others", () => {
    const next = queueReducer([item(1, queued), item(2, queued)], {
      type: "remove",
      key: 1,
    });
    expect(next.map((i) => i.key)).toEqual([2]);
  });

  it("ignores a key it does not know", () => {
    const items = [item(1, queued)];
    expect(queueReducer(items, { type: "start", key: 9 })).toEqual(items);
    expect(
      queueReducer(items, {
        type: "fail",
        key: 9,
        message: "x",
        retryAfter: null,
      }),
    ).toEqual(items);
  });
});
