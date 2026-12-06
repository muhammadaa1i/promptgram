import type { Attachment } from "../api/attachment-schema";

/** The one part of a cached post the attachment code reads and writes.
 *  Typed here so attachments never import the post type (feature rule). */
export interface WithAttachments {
  attachments: Attachment[];
}
