// The CSRF token lives in memory only (docs/frontend.md section 3).
// A page reload loses it; the client fetches a new one on the next write.

export const CSRF_HEADER = "X-CSRF-Token";

let token: string | null = null;

export function getCsrfToken(): string | null {
  return token;
}

/** login, register and logout answers carry a fresh token: store it. */
export function setCsrfToken(value: string): void {
  token = value;
}

export function clearCsrfToken(): void {
  token = null;
}
