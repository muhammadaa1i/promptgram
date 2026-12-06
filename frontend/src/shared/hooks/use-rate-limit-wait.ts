import { isRateLimited, waitSeconds } from "@/shared/lib/rate-limit";
import { useCooldown } from "./use-cooldown";

/** The wait after a 429. Call `onError` with every failed request: a
 *  rate-limit answer starts the countdown in `left`, other errors do not. */
export function useRateLimitWait() {
  const cooldown = useCooldown();
  const onError = (err: unknown) => {
    if (isRateLimited(err)) cooldown.start(waitSeconds(err));
  };
  return { left: cooldown.left, onError };
}
