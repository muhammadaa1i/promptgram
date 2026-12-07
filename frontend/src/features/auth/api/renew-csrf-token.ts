import { request } from "@/shared/api/client";
import { clearCsrfToken, setCsrfToken } from "@/shared/api/csrf";
import { csrfAnswerSchema } from "@/shared/api/csrf-schema";

/** Login, register and logout end the old session, so its token is dead
 *  (403 csrf_failed). Drop it and ask for the new session's token now.
 *  A failed ask is not a failed login: the next write asks again. */
export async function renewCsrfToken(): Promise<void> {
  clearCsrfToken();
  try {
    const { csrf_token } = await request("GET", "/auth/csrf", csrfAnswerSchema);
    setCsrfToken(csrf_token);
  } catch {
    // nothing to do here: the client fetches the token before its next write
  }
}
