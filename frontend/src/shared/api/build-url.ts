import type { RequestOptions } from "./types";

const API_PREFIX = "/api/v1";

/** Relative URL: nginx and the Vite proxy make the API same-origin. */
export function buildUrl(path: string, query: RequestOptions["query"]): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) params.set(key, String(value));
  }
  const qs = params.toString();
  return `${API_PREFIX}${path}${qs ? `?${qs}` : ""}`;
}
