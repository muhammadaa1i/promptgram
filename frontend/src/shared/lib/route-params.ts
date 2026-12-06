// Route params arrive as strings from the URL. A value that cannot be an id
// or a username is rejected here, so the page shows "not found" without
// calling the API (docs/frontend.md, section 1).

const MAX_ID = 2_147_483_647; // PostgreSQL integer

export type PostId = number & { readonly __brand: "PostId" };

export function parsePostId(raw: string | undefined): PostId | null {
  if (raw === undefined || !/^[1-9]\d{0,9}$/.test(raw)) return null;
  const id = Number(raw);
  return id <= MAX_ID ? (id as PostId) : null;
}

export function parseUsername(raw: string | undefined): string | null {
  if (raw === undefined || !/^[A-Za-z0-9_]{3,30}$/.test(raw)) return null;
  return raw;
}
