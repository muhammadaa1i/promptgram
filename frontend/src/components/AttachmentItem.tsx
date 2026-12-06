import type { Attachment } from "@/api/attachment-schema";
import { AttachmentFile } from "@/components/AttachmentFile";
import { AttachmentImage } from "@/components/AttachmentImage";
import { DeleteAttachmentButton } from "@/components/DeleteAttachmentButton";
import styles from "./AttachmentItem.module.css";

interface AttachmentItemProps {
  attachment: Attachment;
  canDelete: boolean;
}

export function AttachmentItem({ attachment, canDelete }: AttachmentItemProps) {
  return (
    <li className={styles.item}>
      {attachment.kind === "image" ? (
        <AttachmentImage attachment={attachment} />
      ) : (
        <AttachmentFile attachment={attachment} />
      )}
      {canDelete ? (
        <DeleteAttachmentButton
          postId={attachment.post_id}
          id={attachment.id}
          name={attachment.original_name}
        />
      ) : null}
    </li>
  );
}
