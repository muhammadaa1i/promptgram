import { isAbort } from "@/shared/api/errors";
import type { Attachment } from "../api/attachment-schema";
import { toUploadError } from "./to-upload-error";
import type { QueueAction, UploadBlock } from "./upload-types";

/** The request that sends one file (the api's uploadAttachment, with the
 *  post already chosen). */
export type UploadFn = (file: File, signal: AbortSignal) => Promise<Attachment>;

export interface SentUpload {
  /** What happened to the file, for the queue. */
  action: QueueAction;
  /** Set when no other file can go either. */
  block: UploadBlock | null;
}

/** Send one file and say how it went. Never throws: a cancel, a refused
 *  file and a dead post are all answers the queue knows how to show. */
export async function sendUpload(
  key: number,
  file: File,
  upload: UploadFn,
  signal: AbortSignal,
): Promise<SentUpload> {
  try {
    const attachment = await upload(file, signal);
    return { action: { type: "done", key, attachment }, block: null };
  } catch (err) {
    if (isAbort(err, signal)) {
      const action: QueueAction = {
        type: "fail",
        key,
        message: "Cancelled.",
        retryAfter: null,
      };
      return { action, block: null };
    }
    const { message, retryAfter, fatal } = toUploadError(err);
    return { action: { type: "fail", key, message, retryAfter }, block: fatal };
  }
}
