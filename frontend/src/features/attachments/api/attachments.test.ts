import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { deleteAttachment, mediaUrl, uploadAttachment } from "./attachments";
import { allowWrites } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makeAttachment } from "@/test/post-fixtures";
import { errorBody } from "@/test/error-body";

const API = "/api/v1";

describe("mediaUrl", () => {
  it("is built from the id, never from the url the API sent", () => {
    expect(mediaUrl(7)).toBe("/api/v1/media/7");
  });
});

describe("uploadAttachment", () => {
  it("sends one multipart field `file` with the csrf token", async () => {
    allowWrites();
    let seen: { token: string | null; type: string; raw: string } | null = null;
    server.use(
      http.post(`${API}/posts/3/attachments`, async ({ request }) => {
        seen = {
          token: request.headers.get("X-CSRF-Token"),
          type: request.headers.get("Content-Type") ?? "",
          raw: await request.text(),
        };
        return HttpResponse.json(makeAttachment({ id: 9 }), { status: 201 });
      }),
    );
    const file = new File(["hello"], "notes.txt", { type: "text/plain" });
    const att = await uploadAttachment(3, file);
    expect(att.id).toBe(9);
    expect(seen).toMatchObject({
      token: "test-token",
      type: expect.stringMatching(/^multipart\/form-data; boundary=/),
      raw: expect.stringContaining('name="file"; filename="notes.txt"'),
    });
    expect(seen).toMatchObject({ raw: expect.stringContaining("hello") });
  });

  it.each([
    [422, "validation_error", "file"],
    [413, "payload_too_large", null],
    [403, "forbidden", null],
    [404, "not_found", null],
  ])("throws the server's %s", async (status, code, field) => {
    allowWrites();
    server.use(
      http.post(`${API}/posts/3/attachments`, () =>
        HttpResponse.json(
          errorBody(code, "nope", field ? { [field]: "nope" } : undefined),
          { status },
        ),
      ),
    );
    await expect(
      uploadAttachment(3, new File(["x"], "a.txt")),
    ).rejects.toMatchObject({ status, code, field });
  });

  it("keeps Retry-After of a 429", async () => {
    allowWrites();
    server.use(
      http.post(`${API}/posts/3/attachments`, () =>
        HttpResponse.json(errorBody("rate_limited", "slow"), {
          status: 429,
          headers: { "Retry-After": "12" },
        }),
      ),
    );
    await expect(
      uploadAttachment(3, new File(["x"], "a.txt")),
    ).rejects.toMatchObject({ status: 429, retryAfter: 12 });
  });

  it("stops when the signal aborts", async () => {
    allowWrites();
    server.use(
      http.post(`${API}/posts/3/attachments`, async () => {
        await new Promise((resolve) => setTimeout(resolve, 200));
        return HttpResponse.json(makeAttachment(), { status: 201 });
      }),
    );
    const controller = new AbortController();
    const pending = uploadAttachment(
      3,
      new File(["x"], "a.txt"),
      controller.signal,
    );
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });
});

describe("deleteAttachment", () => {
  it("answers nothing on 204", async () => {
    allowWrites();
    server.use(
      http.delete(
        `${API}/attachments/5`,
        () => new HttpResponse(null, { status: 204 }),
      ),
    );
    await expect(deleteAttachment(5)).resolves.toBeUndefined();
  });

  it("throws not_found when it is already gone", async () => {
    allowWrites();
    server.use(
      http.delete(`${API}/attachments/5`, () =>
        HttpResponse.json(errorBody("not_found", "x"), { status: 404 }),
      ),
    );
    await expect(deleteAttachment(5)).rejects.toMatchObject({ status: 404 });
  });
});
