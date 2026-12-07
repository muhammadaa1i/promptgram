import { describe, expect, it } from "vitest";
import { z } from "zod";
import { expectNoContent, parseBody } from "./parse-body";

const schema = z.object({ ok: z.boolean() });
const json = (body: string, status = 200) => new Response(body, { status });

describe("parseBody", () => {
  it("returns the checked data", async () => {
    await expect(parseBody(json('{"ok":true}'), schema)).resolves.toEqual({
      ok: true,
    });
  });

  it("rejects an answer that is not JSON", async () => {
    await expect(parseBody(json("<html>"), schema)).rejects.toMatchObject({
      code: "invalid_response",
      message: "Unreadable answer",
    });
  });

  it("rejects JSON the schema does not accept", async () => {
    await expect(parseBody(json('{"ok":1}'), schema)).rejects.toMatchObject({
      code: "invalid_response",
      message: "Unexpected answer",
    });
  });

  it("rethrows an abort while the body is being read", async () => {
    const ctrl = new AbortController();
    ctrl.abort();
    const res = {
      status: 200,
      json: () => Promise.reject(new DOMException("x", "AbortError")),
    } as unknown as Response;
    await expect(parseBody(res, schema, ctrl.signal)).rejects.toMatchObject({
      name: "AbortError",
    });
  });
});

describe("expectNoContent", () => {
  it("accepts 204", () => {
    expect(() =>
      expectNoContent(new Response(null, { status: 204 })),
    ).not.toThrow();
  });

  it("rejects any other success status", () => {
    expect(() => expectNoContent(json("{}", 200))).toThrowError(
      expect.objectContaining({ code: "invalid_response", status: 200 }),
    );
  });
});
