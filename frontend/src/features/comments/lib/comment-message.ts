import { ApiError } from "@/shared/api/errors";

/** What the delete dialog says when the request failed. */
export function deleteCommentMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 403) {
    return "You can only delete your own comments.";
  }
  return "Could not delete the comment. Try again.";
}
