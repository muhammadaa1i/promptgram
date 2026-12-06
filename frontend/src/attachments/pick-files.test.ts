import { describe, expect, it } from "vitest";
import { MAX_BYTES } from "@/attachments/attachment-rules";
import { splitPicked } from "@/attachments/pick-files";

const file = (name: string, size = 10) =>
  new File([new Uint8Array(size)], name);

describe("splitPicked", () => {
  it("takes every good file while there is room", () => {
    const a = file("a.png");
    const b = file("b.pdf");
    expect(splitPicked([a, b], 4)).toEqual({ accepted: [a, b], rejected: [] });
  });

  it("names each refused file and says why", () => {
    const good = file("a.png");
    const result = splitPicked(
      [file("x.exe"), good, file("e.png", 0), file("big.png", MAX_BYTES + 1)],
      4,
    );
    expect(result.accepted).toEqual([good]);
    expect(result.rejected).toEqual([
      expect.stringMatching(/^x\.exe is not an allowed type/),
      "e.png is empty",
      "big.png is over 5 MB",
    ]);
  });

  it("stops at the free places and says the limit is reached", () => {
    const [a, b, c] = [file("a.png"), file("b.png"), file("c.png")] as [
      File,
      File,
      File,
    ];
    expect(splitPicked([a, b, c], 1)).toEqual({
      accepted: [a],
      rejected: [
        "b.png was not added: limit of 4 files reached",
        "c.png was not added: limit of 4 files reached",
      ],
    });
  });

  it("does not spend a place on a refused file", () => {
    const good = file("a.png");
    expect(splitPicked([file("x.exe"), good], 1).accepted).toEqual([good]);
  });

  it("accepts nothing when there is no room", () => {
    expect(splitPicked([file("a.png")], 0).accepted).toEqual([]);
    expect(splitPicked([], 3)).toEqual({ accepted: [], rejected: [] });
  });
});
