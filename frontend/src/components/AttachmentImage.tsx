import { useState } from "react";
import { mediaUrl } from "@/api/attachments";
import type { Attachment } from "@/api/attachment-schema";
import { formatSize } from "@/attachments/format-size";
import styles from "./AttachmentImage.module.css";

/** An image in a fixed-ratio box: the page does not jump while it loads. */
export function AttachmentImage({ attachment }: { attachment: Attachment }) {
  const [broken, setBroken] = useState(false);
  return (
    <figure className={styles.figure}>
      <div className={styles.box}>
        {broken ? (
          <p className={styles.broken}>Image unavailable</p>
        ) : (
          <img
            className={styles.image}
            src={mediaUrl(attachment.id)}
            alt={attachment.original_name}
            loading="lazy"
            decoding="async"
            onError={() => setBroken(true)}
          />
        )}
      </div>
      <figcaption className={styles.caption}>
        {attachment.original_name} ({formatSize(attachment.size_bytes)})
      </figcaption>
    </figure>
  );
}
