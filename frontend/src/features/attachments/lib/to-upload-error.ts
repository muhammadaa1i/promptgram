import { ApiError } from "@/shared/api/errors";
import { ALLOWED_EXTENSIONS } from "./attachment-rules";
import { waitSeconds } from "@/shared/lib/rate-limit";

// the server starts its words with the field name: "file: <reason>"
const FILE_LABEL = /^file:\s*/;

export interface UploadError {
  message: string;
  /** Seconds before another try makes sense (a 429), else null. */
  retryAfter: number | null;
  /** The whole post is out of reach: no file can go, so the queue stops. */
  fatal: "forbidden" | "gone" | null;
}

const failure = (
  message: string,
  extra: Partial<Omit<UploadError, "message">> = {},
): UploadError => ({ message, retryAfter: null, fatal: null, ...extra });

/** What a failed upload says on its row (docs/api.md, "Attachments"). */
export function toUploadError(err: unknown): UploadError {
  if (!(err instanceof ApiError)) return failure("Upload failed. Try again.");
  if (err.code === "unsupported_file_type") {
    return failure(
      "Not an allowed file type, or its name does not match its content " +
        `(${ALLOWED_EXTENSIONS.join(", ")}).`,
    );
  }
  if (err.code === "attachment_limit") {
    return failure("This post already has the most files it can hold (4).");
  }
  if (err.code === "file_too_large") {
    return failure("File too large (max 5 MB).");
  }
  const fileReason = err.fields["file"];
  if (err.status === 422 && fileReason !== undefined) {
    return failure(fileReason.replace(FILE_LABEL, ""));
  }
  if (err.status === 413) return failure("File too large (max 5 MB).");
  if (err.status === 429) {
    return failure("Too many uploads. Wait a moment, then retry.", {
      retryAfter: waitSeconds(err),
    });
  }
  if (err.status === 403) {
    return failure("You can only change your own posts.", {
      fatal: "forbidden",
    });
  }
  if (err.status === 404) {
    return failure("This post no longer exists.", { fatal: "gone" });
  }
  if (err.status === 0) {
    return failure("Could not reach the server. Try again.");
  }
  return failure("Upload failed. Try again.");
}
