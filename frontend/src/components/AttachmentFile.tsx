import { mediaUrl } from "@/api/attachments";
import type { Attachment } from "@/api/attachment-schema";
import { formatSize } from "@/attachments/format-size";
import styles from "./AttachmentFile.module.css";

/** Any other file: a download link with its name and size. */
export function AttachmentFile({ attachment }: { attachment: Attachment }) {
  return (
    <a
      className={styles.link}
      href={mediaUrl(attachment.id)}
      download={attachment.original_name}
    >
      {attachment.original_name} ({formatSize(attachment.size_bytes)})
    </a>
  );
}
