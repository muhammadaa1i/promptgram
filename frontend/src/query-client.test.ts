import { describe, expect, it } from "vitest";
import { queryClient } from "@/query-client";

describe("queryClient", () => {
  it("retries a failed read once", () => {
    expect(queryClient.getDefaultOptions().queries?.retry).toBe(1);
  });

  it("never retries a mutation", () => {
    expect(queryClient.getDefaultOptions().mutations?.retry).toBe(false);
  });
});
