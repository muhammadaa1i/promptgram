export const MIN_QUERY = 2;
export const MAX_QUERY = 100;

/** What the `q` of the address is worth: nothing typed, too short, too
 *  long, a NUL character (the API refuses it), or good to send. */
export type SearchInput =
  | { kind: "empty" }
  | { kind: "short" }
  | { kind: "long" }
  | { kind: "bad" }
  | { kind: "ok"; q: string };

/** Read the raw `q`. The API trims and counts characters (a smiley is
 *  one), so this does the same and sends nothing it would refuse. */
export function readQuery(raw: string | null): SearchInput {
  const q = (raw ?? "").trim();
  if (q === "") return { kind: "empty" };
  if (q.includes("\u0000")) return { kind: "bad" };
  const size = [...q].length;
  if (size < MIN_QUERY) return { kind: "short" };
  if (size > MAX_QUERY) return { kind: "long" };
  return { kind: "ok", q };
}

/** The address of the results of `text` ("/search" when nothing typed). */
export function searchPath(text: string): string {
  const q = text.trim();
  return q === "" ? "/search" : `/search?q=${encodeURIComponent(q)}`;
}
