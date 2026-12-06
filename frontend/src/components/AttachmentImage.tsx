import { mediaUrl } from "@/api/attachments";
import type { Attachment } from "@/api/attachment-schema";
import { formatSize } from "@/attachments/format-size";
import styles from "./AttachmentImage.module.css";

/** An image in a fixed-ratio box: the page does not jump while it loads. */
export function AttachmentImage({ attachment }: { attachment: Attachment }) {
  return (
    <figure className={styles.figure}>
      <div className={styles.box}>
        <img
          className={styles.image}
          src={mediaUrl(attachment.id)}
          alt={attachment.original_name}
          loading="lazy"
          decoding="async"
        />
      </div>
      <figcaption className={styles.caption}>
        {attachment.original_name} ({formatSize(attachment.size_bytes)})
      </figcaption>
    </figure>
  );
}
