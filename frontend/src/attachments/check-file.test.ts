import { describe, expect, it } from "vitest";
import { MAX_BYTES } from "@/attachments/attachment-rules";
import { checkFile } from "@/attachments/check-file";

function fileOf(name: string, size: number): File {
  return new File([new Uint8Array(size)], name);
}

describe("checkFile", () => {
  it.each([
    "a.png",
    "a.jpg",
    "a.jpeg",
    "a.gif",
    "a.webp",
    "a.pdf",
    "a.txt",
    "a.md",
    "a.csv",
    "a.json",
  ])("accepts %s", (name) => {
    expect(checkFile(fileOf(name, 10))).toBeNull();
  });

  it("ignores the case of the extension and uses the last dot", () => {
    expect(checkFile(fileOf("PHOTO.PNG", 10))).toBeNull();
    expect(checkFile(fileOf("a.tar.txt", 10))).toBeNull();
  });

  it("accepts exactly 5 MB and refuses one byte more", () => {
    expect(checkFile(fileOf("a.png", MAX_BYTES))).toBeNull();
    expect(checkFile(fileOf("a.png", MAX_BYTES + 1))).toBe("is over 5 MB");
  });

  it("refuses an empty file", () => {
    expect(checkFile(fileOf("a.png", 0))).toBe("is empty");
  });

  it.each(["virus.exe", "a.svg", "a.zip", "a.png.exe", "noext", ".png", "a."])(
    "refuses the type of %s",
    (name) => {
      expect(checkFile(fileOf(name, 10))).toMatch(/^is not an allowed type/);
    },
  );

  it("checks the size before the type", () => {
    expect(checkFile(fileOf("a.exe", 0))).toBe("is empty");
  });
});
