import { MAX_FILES } from "./attachment-rules";
import type { UploadItem } from "./upload-types";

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
