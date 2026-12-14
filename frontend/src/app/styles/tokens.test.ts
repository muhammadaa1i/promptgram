import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrast } from "./contrast";

type Tokens = Record<string, string>;

function read(block: string): Tokens {
  const found: Tokens = {};
  for (const m of block.matchAll(/(--[a-z0-9-]+):\s*(#[0-9a-f]{6})\s*;/g)) {
    found[m[1] ?? ""] = m[2] ?? "";
  }
  return found;
}

const tokensCss = readFileSync("src/app/styles/tokens.css", "utf-8");
const [lightPart = "", darkPart = ""] = tokensCss.split("@media");
const light = read(lightPart);
const dark = { ...light, ...read(darkPart) };

/** [foreground, background, minimum ratio]: 4.5 text, 3 borders/rings. */
const PAIRS = [
  ["--color-text", "--color-bg", 4.5],
  ["--color-text", "--color-surface", 4.5],
  ["--color-text-muted", "--color-bg", 4.5],
  ["--color-text-muted", "--color-surface", 4.5],
  ["--color-accent-text", "--color-bg", 4.5],
  ["--color-accent-text", "--color-surface", 4.5],
  ["--color-on-accent", "--color-accent", 4.5],
  ["--color-on-accent", "--color-accent-hover", 4.5],
  ["--color-danger", "--color-bg", 4.5],
  ["--color-danger", "--color-surface", 4.5],
  ["--color-danger", "--color-danger-bg", 4.5],
  ["--color-border", "--color-bg", 3],
  ["--color-border", "--color-surface", 3],
  ["--color-focus", "--color-bg", 3],
  ["--color-focus", "--color-surface", 3],
] as const;

describe.each([
  ["light", light],
  ["dark", dark],
])("%s tokens", (_mode, tokens) => {
  it.each(PAIRS)("%s on %s is at least %s:1", (fg, bg, min) => {
    const a = tokens[fg];
    const b = tokens[bg];
    expect(a, fg).toBeDefined();
    expect(b, bg).toBeDefined();
    expect(contrast(a ?? "", b ?? "")).toBeGreaterThanOrEqual(min);
  });
});
