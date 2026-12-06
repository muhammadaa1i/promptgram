import { formatSize } from "@/attachments/format-size";
import type { UploadItem } from "@/attachments/upload-queue";
import { UploadFailed } from "@/components/UploadFailed";
import { UploadSending } from "@/components/UploadSending";
import { UploadWaiting } from "@/components/UploadWaiting";
import styles from "./AttachmentsEditor.module.css";

interface UploadRowProps {
  item: UploadItem;
  onCancel: (key: number) => void;
  onRetry: (key: number) => void;
  onRemove: (key: number) => void;
}

function UploadStatus({ item, onCancel, onRetry, onRemove }: UploadRowProps) {
  const { key, file, state } = item;
  switch (state.status) {
    case "queued":
      return <UploadWaiting name={file.name} onRemove={() => onRemove(key)} />;
    case "uploading":
      return <UploadSending name={file.name} onCancel={() => onCancel(key)} />;
    case "failed":
      return (
        <UploadFailed
          name={file.name}
          message={state.message}
          retryAfter={state.retryAfter}
          onRetry={() => onRetry(key)}
          onRemove={() => onRemove(key)}
        />
      );
    case "done":
      return null;
    default: {
      const unreachable: never = state;
      return unreachable;
    }
  }
}

export function UploadRow(props: UploadRowProps) {
  const { file } = props.item;
  return (
    <li aria-label={file.name} className={styles.row}>
      <span>
        {file.name} ({formatSize(file.size)})
      </span>
      <UploadStatus {...props} />
    </li>
  );
}
