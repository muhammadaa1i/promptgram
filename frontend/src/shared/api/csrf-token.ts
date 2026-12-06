import { csrfGeneration, getCsrfToken, setCsrfToken } from "./csrf";
import { csrfAnswerSchema } from "./csrf-schema";
import { toApiError } from "./errors";
import { parseBody } from "./parse-body";
import { send } from "./send";
import type { Transport } from "./types";

const csrfRequest = {
  method: "GET",
  path: "/auth/csrf",
  options: {},
} as const;

/** `() => token`: the token in memory, or one fetched now. Parallel
 *  writes share one fetch (and no caller's abort can cancel it for the
 *  others). A failed fetch is not remembered. */
export function createTokenSource(transport: Transport): () => Promise<string> {
  let pending: Promise<string> | null = null;

  async function fetchToken(): Promise<string> {
    const before = csrfGeneration();
    const res = await send(transport, csrfRequest, null);
    if (!res.ok) throw await toApiError(res);
    const { csrf_token } = await parseBody(res, csrfAnswerSchema);
    // A login, register or logout answer landed while this fetch was on its
    // way: that token is newer, so this one must not replace it.
    if (csrfGeneration() !== before) return getCsrfToken() ?? csrf_token;
    setCsrfToken(csrf_token);
    return csrf_token;
  }

  return async () => {
    const known = getCsrfToken();
    if (known !== null) return known;
    pending ??= fetchToken().finally(() => {
      pending = null;
    });
    return pending;
  };
}
