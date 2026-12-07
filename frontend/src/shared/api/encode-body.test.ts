import { describe, expect, it } from "vitest";
import { encodeBody } from "./encode-body";

describe("encodeBody", () => {
  it("sends nothing when there is no body", () => {
    expect(encodeBody(undefined)).toEqual({
      body: undefined,
      contentType: null,
    });
  });

  it("sends an object and an array as JSON", () => {
    expect(encodeBody({ a: 1 })).toEqual({
      body: '{"a":1}',
      contentType: "application/json",
    });
    expect(encodeBody([1, 2]).body).toBe("[1,2]");
  });

  it("sends null as JSON null (it is a value)", () => {
    expect(encodeBody(null).body).toBe("null");
  });

  it("passes FormData on untouched, with no content type", () => {
    const form = new FormData();
    form.set("file", new File(["x"], "a.txt"));
    const out = encodeBody(form);
    expect(out.body).toBe(form);
    expect(out.contentType).toBeNull();
  });
});
