import { createTokenSource } from "./csrf-token";
import { ApiError, toApiError } from "./errors";
import { isWrite } from "./method";
import { DEFAULT_RULES, type RetryRule } from "./retry-rules";
import { send } from "./send";
import type { HttpRequest, Transport } from "./types";
import { notifyIfSessionLost } from "./unauthorized";

/** `execute(req)`: send the call (with a token for a write), retry by the
 *  rules (each at most once), tell the app when the session is lost. */
export function createExecute(
  transport: Transport,
  rules: readonly RetryRule[] = DEFAULT_RULES,
) {
  const tokenSource = createTokenSource(transport);

  /** The token for a write; a 401 on the way is a lost session like any. */
  async function tokenFor(path: string): Promise<string> {
    try {
      return await tokenSource();
    } catch (err) {
      if (err instanceof ApiError) notifyIfSessionLost(path, err);
      throw err;
    }
  }

  const attempt = async (req: HttpRequest) =>
    send(transport, req, isWrite(req.method) ? await tokenFor(req.path) : null);

  return async function execute(req: HttpRequest): Promise<Response> {
    const used = new Set<RetryRule>();
    for (;;) {
      const res = await attempt(req);
      if (res.ok) return res;
      const error = await toApiError(res, req.options.signal);
      const rule = rules.find((r) => !used.has(r) && r.applies(error, req));
      if (rule === undefined) {
        notifyIfSessionLost(req.path, error);
        throw error;
      }
      used.add(rule);
      rule.prepare();
    }
  };
}
