import { MAX_FILES } from "@/attachments/attachment-rules";
import type { Attachment } from "@/api/attachment-schema";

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

function setState(
  items: UploadItem[],
  key: number,
  state: UploadState,
): UploadItem[] {
  return items.map((item) => (item.key === key ? { ...item, state } : item));
}

export function queueReducer(
  items: UploadItem[],
  action: QueueAction,
): UploadItem[] {
  switch (action.type) {
    case "add":
      return [...items, ...action.items];
    case "start":
      return setState(items, action.key, { status: "uploading" });
    case "done":
      return setState(items, action.key, {
        status: "done",
        attachment: action.attachment,
      });
    case "fail":
      return setState(items, action.key, {
        status: "failed",
        message: action.message,
        retryAfter: action.retryAfter,
      });
    case "retry": {
      const failed = items.find((item) => item.key === action.key);
      if (failed?.state.status !== "failed") return items;
      const rest = items.filter((item) => item.key !== action.key);
      return [...rest, { ...failed, state: { status: "queued" } }];
    }
    case "remove":
      return items.filter((item) => item.key !== action.key);
    default: {
      const unreachable: never = action;
      return unreachable;
    }
  }
}

/** The file to send next: the first one waiting, and only when none is on
 *  its way (one request at a time). */
export function nextQueued(items: UploadItem[]): UploadItem | null {
  if (items.some((item) => item.state.status === "uploading")) return null;
  return items.find((item) => item.state.status === "queued") ?? null;
}

/** Places left for new files. A done file is on the post already, so it is
 *  in `onPost`; a failed one still holds its place (it may be retried). */
export function freeSlots(onPost: number, items: UploadItem[]): number {
  const held = items.filter((item) => item.state.status !== "done").length;
  return Math.max(0, MAX_FILES - onPost - held);
}
