import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { makeAttachment } from "@/test/post-fixtures";
import { sendUpload } from "./send-upload";

const file = new File(["x"], "a.png");
const fails = (error: unknown) => vi.fn(() => Promise.reject(error));
const api = (
  status: number,
  code: ConstructorParameters<typeof ApiError>[1],
  extra: ConstructorParameters<typeof ApiError>[3] = {},
) => new ApiError(status, code, "server says no", extra);

describe("sendUpload", () => {
  it("is a done action with the attachment the server made", async () => {
    const attachment = makeAttachment({ id: 4 });
    const upload = vi.fn(() => Promise.resolve(attachment));
    const signal = new AbortController().signal;
    const sent = await sendUpload(7, file, upload, signal);
    expect(sent).toEqual({
      action: { type: "done", key: 7, attachment },
      block: null,
    });
    expect(upload).toHaveBeenCalledWith(file, signal);
  });

  it("says Cancelled when its own signal was aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    const sent = await sendUpload(
      1,
      file,
      fails(new DOMException("x", "AbortError")),
      controller.signal,
    );
    expect(sent).toEqual({
      action: { type: "fail", key: 1, message: "Cancelled.", retryAfter: null },
      block: null,
    });
  });

  it("keeps the server's words for a refused file", async () => {
    const err = api(422, "validation_error", {
      fields: { file: "server says no" },
    });
    const sent = await sendUpload(
      1,
      file,
      fails(err),
      new AbortController().signal,
    );
    expect(sent).toEqual({
      action: {
        type: "fail",
        key: 1,
        message: "server says no",
        retryAfter: null,
      },
      block: null,
    });
  });

  it("gives the wait of a 429, from the header or a minute", async () => {
    const signal = new AbortController().signal;
    const given = await sendUpload(
      1,
      file,
      fails(api(429, "rate_limited", { retryAfter: 9 })),
      signal,
    );
    const unknown = await sendUpload(
      1,
      file,
      fails(api(429, "rate_limited")),
      signal,
    );
    expect(given.action).toMatchObject({ type: "fail", retryAfter: 9 });
    expect(unknown.action).toMatchObject({ type: "fail", retryAfter: 60 });
    expect(given.block).toBeNull();
  });

  it("blocks the queue on a 403 and a 404", async () => {
    const signal = new AbortController().signal;
    const forbidden = await sendUpload(
      1,
      file,
      fails(api(403, "forbidden")),
      signal,
    );
    const gone = await sendUpload(
      1,
      file,
      fails(api(404, "not_found")),
      signal,
    );
    expect(forbidden.block).toBe("forbidden");
    expect(gone.block).toBe("gone");
  });
});
