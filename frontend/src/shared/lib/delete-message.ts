import { ApiError } from "@/shared/api/errors";

/** What a delete dialog says when the request failed. `noun` is the thing
 *  ("post"), `plural` the same for the 403 text ("posts"). */
export function deleteMessage(
  err: unknown,
  noun: string,
  plural: string,
): string {
  if (err instanceof ApiError && err.status === 403) {
    return `You can only delete your own ${plural}.`;
  }
  return `Could not delete the ${noun}. Try again.`;
}
