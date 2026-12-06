import type { Attachment } from "@/api/attachment-schema";
import { AttachmentItem } from "@/components/AttachmentItem";
import styles from "./PostAttachments.module.css";

interface PostAttachmentsProps {
  attachments: Attachment[];
  canDelete: boolean;
}

/** The files of a post, in the order the API sends (oldest first). */
export function PostAttachments({
  attachments,
  canDelete,
}: PostAttachmentsProps) {
  if (attachments.length === 0) return null;
  return (
    <section aria-labelledby="attachments-heading">
      <h2 id="attachments-heading" className={styles.heading}>
        Attachments
      </h2>
      <ul className={styles.list}>
        {attachments.map((attachment) => (
          <AttachmentItem
            key={attachment.id}
            attachment={attachment}
            canDelete={canDelete}
          />
        ))}
      </ul>
    </section>
  );
}
