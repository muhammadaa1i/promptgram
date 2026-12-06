import { describe, expect, it } from "vitest";
import { formatDate } from "@/lib/format-date";

// Built from local parts, so the test gives the same answer in any timezone.
const local = (y: number, m: number, d: number) =>
  new Date(y, m - 1, d, 12).toISOString();

describe("formatDate", () => {
  it("writes day, short month and year", () => {
    expect(formatDate(local(2026, 12, 6))).toBe("6 Dec 2026");
    expect(formatDate(local(2027, 1, 31))).toBe("31 Jan 2027");
  });

  it("gives an empty string for a value that is not a date", () => {
    expect(formatDate("")).toBe("");
    expect(formatDate("not a date")).toBe("");
  });
});
