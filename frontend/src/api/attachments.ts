import { request, requestVoid } from "@/shared/api/client";
import { attachmentSchema } from "@/api/attachment-schema";
import type { Attachment } from "@/api/attachment-schema";

/** Where the browser loads a file from (same origin, same cookie). Built
 *  from the id: the `url` field of the answer is never followed. */
export function mediaUrl(id: number): string {
  return `/api/v1/media/${id}`;
}

/** One file per request, in the single multipart field `file`. */
export function uploadAttachment(
  postId: number,
  file: File,
  signal?: AbortSignal,
): Promise<Attachment> {
  const body = new FormData();
  body.append("file", file);
  return request("POST", `/posts/${postId}/attachments`, attachmentSchema, {
    body,
    ...(signal ? { signal } : {}),
  });
}

export function deleteAttachment(id: number): Promise<void> {
  return requestVoid("DELETE", `/attachments/${id}`);
}
