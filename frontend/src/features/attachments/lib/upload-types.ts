import type { Attachment } from "../api/attachment-schema";

/** One file on its way. `status` decides which other fields exist. */
export type UploadState =
  | { status: "queued" }
  | { status: "uploading" }
  | { status: "done"; attachment: Attachment }
  | { status: "failed"; message: string; retryAfter: number | null };

export interface UploadItem {
  /** Identity of the row; two picks of the same file are two items. */
  key: number;
  file: File;
  state: UploadState;
}

export type QueueAction =
  | { type: "add"; items: UploadItem[] }
  | { type: "start"; key: number }
  | { type: "done"; key: number; attachment: Attachment }
  | { type: "fail"; key: number; message: string; retryAfter: number | null }
  | { type: "retry"; key: number }
  | { type: "remove"; key: number };

/** Why the whole queue stopped: the post is out of reach (403 or 404). */
export type UploadBlock = "forbidden" | "gone";
