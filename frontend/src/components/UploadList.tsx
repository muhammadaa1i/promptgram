import type { UploadItem } from "@/attachments/upload-queue";
import { UploadRow } from "@/components/UploadRow";
import styles from "./AttachmentsEditor.module.css";

interface UploadListProps {
  items: UploadItem[];
  onCancel: (key: number) => void;
  onRetry: (key: number) => void;
  onRemove: (key: number) => void;
}

/** Files on their way. A finished one leaves: it shows with the post's files. */
export function UploadList({ items, ...actions }: UploadListProps) {
  const open = items.filter((item) => item.state.status !== "done");
  if (open.length === 0) return null;
  return (
    <ul aria-live="polite" className={styles.list}>
      {open.map((item) => (
        <UploadRow key={item.key} item={item} {...actions} />
      ))}
    </ul>
  );
}
