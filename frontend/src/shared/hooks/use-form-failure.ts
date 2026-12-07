import { useState } from "react";
import { useRateLimitWait } from "./use-rate-limit-wait";

/** What went wrong with the last submit, and the wait after a 429.
 *  `toFailure` is the form's own mapper (error -> field / form / gone ...).
 *  `record(err)` is called from the catch: it starts the wait, remembers the
 *  error and returns the failure so the caller can route a field error to
 *  its input. `failure` is worked out again with the live wait, so "Try
 *  again in 5 s" counts down and ends as null. */
export function useFormFailure<F>(
  toFailure: (err: unknown, waitLeft: number) => F,
) {
  const wait = useRateLimitWait();
  const [lastError, setLastError] = useState<unknown>(null);

  const record = (err: unknown): F => {
    wait.onError(err);
    setLastError(err);
    return toFailure(err, 1);
  };
  const clear = () => setLastError(null);
  const failure = lastError === null ? null : toFailure(lastError, wait.left);
  return { failure, waitLeft: wait.left, record, clear };
}
