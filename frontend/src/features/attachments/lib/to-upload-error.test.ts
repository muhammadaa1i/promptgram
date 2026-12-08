import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { toUploadError } from "./to-upload-error";

const api = (
  status: number,
  code: ConstructorParameters<typeof ApiError>[1],
  extra: ConstructorParameters<typeof ApiError>[3] = {},
) => new ApiError(status, code, "server says no", extra);

describe("toUploadError", () => {
  it("shows the server's own words for a refused file (422 on `file`)", () => {
    expect(
      toUploadError(
        api(422, "validation_error", { fields: { file: "not allowed" } }),
      ),
    ).toEqual({ message: "not allowed", retryAfter: null, fatal: null });
  });

  it("drops the `file:` label the server puts in front of its words", () => {
    const err = new ApiError(422, "validation_error", "Invalid", {
      fields: { file: "file: not allowed" },
    });
    expect(toUploadError(err).message).toBe("not allowed");
  });

  it("does not trust the words of a 422 on another field", () => {
    expect(
      toUploadError(api(422, "validation_error", { fields: { title: "x" } }))
        .message,
    ).toBe("Upload failed. Try again.");
  });

  it("explains a body that is too large", () => {
    expect(toUploadError(api(413, "payload_too_large")).message).toBe(
      "File too large (max 5 MB).",
    );
  });

  it("explains a type that is not allowed or does not match (415)", () => {
    expect(toUploadError(api(415, "unsupported_file_type")).message).toBe(
      "Not an allowed file type, or its name does not match its content " +
        "(png, jpg, jpeg, gif, webp, pdf, txt, md).",
    );
  });

  it("explains a file over 5 MB (413 file_too_large)", () => {
    expect(toUploadError(api(413, "file_too_large"))).toEqual({
      message: "File too large (max 5 MB).",
      retryAfter: null,
      fatal: null,
    });
  });

  it("says the post is full on a 409 attachment_limit, without stopping", () => {
    expect(toUploadError(api(409, "attachment_limit"))).toEqual({
      message: "This post already has the most files it can hold (4).",
      retryAfter: null,
      fatal: null,
    });
  });

  it("asks to wait on a 429, for as long as the server said", () => {
    expect(toUploadError(api(429, "rate_limited", { retryAfter: 12 }))).toEqual(
      {
        message: "Too many uploads. Wait a moment, then retry.",
        retryAfter: 12,
        fatal: null,
      },
    );
  });

  it("waits a minute when a 429 does not say how long", () => {
    expect(toUploadError(api(429, "rate_limited")).retryAfter).toBe(60);
  });

  it("stops everything on 403 and 404", () => {
    expect(toUploadError(api(403, "forbidden"))).toMatchObject({
      fatal: "forbidden",
    });
    expect(toUploadError(api(404, "not_found"))).toMatchObject({
      fatal: "gone",
    });
  });

  it("says the server cannot be reached", () => {
    expect(toUploadError(api(0, "network_error")).message).toBe(
      "Could not reach the server. Try again.",
    );
  });

  it("falls back for 5xx and for anything that is not an ApiError", () => {
    expect(toUploadError(api(500, "internal_error")).message).toBe(
      "Upload failed. Try again.",
    );
    expect(toUploadError(new Error("x")).message).toBe(
      "Upload failed. Try again.",
    );
    expect(toUploadError("boom").fatal).toBeNull();
  });
});
