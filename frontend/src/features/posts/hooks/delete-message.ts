import { ApiError } from "@/shared/api/errors";

/** What the delete dialog says when the request failed. */
export function deleteMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 403) {
    return "You can only delete your own posts.";
  }
  return "Could not delete the post. Try again.";
}
