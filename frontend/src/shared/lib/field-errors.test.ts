import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/errors";
import { fieldErrors } from "./field-errors";
import { isOneOf } from "./is-one-of";

const isName = isOneOf(["title", "prompt"] as const);
const err = (fields: Record<string, string>) =>
  new ApiError(422, "validation_error", "Invalid", { fields });

describe("fieldErrors", () => {
  it("lists every known field with its reason, in the server's order", () => {
    expect(
      fieldErrors(err({ prompt: "too short", title: "is required" }), isName),
    ).toEqual([
      { field: "prompt", message: "too short" },
      { field: "title", message: "is required" },
    ]);
  });

  it("leaves out the names the form has no input for", () => {
    expect(fieldErrors(err({ cursor: "bad", title: "x" }), isName)).toEqual([
      { field: "title", message: "x" },
    ]);
  });

  it("is empty when the answer names no field", () => {
    expect(fieldErrors(err({}), isName)).toEqual([]);
  });
});
