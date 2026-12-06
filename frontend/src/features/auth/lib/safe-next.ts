// `next` comes from the URL, so anyone can put anything in it. Only a plain
// path of this app is followed (docs/frontend.md, section 5).

const MAX_LENGTH = 512;
const AUTH_PAGES = ["/login", "/register"];

function hasUnsafeChar(value: string): boolean {
  return [...value].some((ch) => {
    const code = ch.charCodeAt(0);
    return ch === "\\" || /\s/.test(ch) || code < 0x20 || code === 0x7f;
  });
}

export function safeNext(raw: string | null | undefined): string {
  if (!raw || raw.length > MAX_LENGTH) return "/";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/";
  // backslashes, whitespace and control characters: browsers fold some of
  // them into "/" or ignore them, which can turn "/x" into "//host"
  if (hasUnsafeChar(raw)) return "/";
  const path = raw.split(/[?#]/, 1)[0] ?? "";
  return AUTH_PAGES.includes(path) ? "/" : raw;
}
