import type { ChangeEvent } from "react";
import { ACCEPT, MAX_FILES } from "@/attachments/attachment-rules";
import styles from "./AttachmentsEditor.module.css";

interface AttachmentPickerProps {
  /** Places left for files; 0 turns the picker off. */
  free: number;
  onPick: (files: File[]) => void;
}

export function AttachmentPicker({ free, onPick }: AttachmentPickerProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    // so that picking the same file again fires a change again
    input.value = "";
    if (files.length > 0) onPick(files);
  };
  return (
    <div className={styles.picker}>
      <label htmlFor="attachment-input">Add files</label>
      <input
        id="attachment-input"
        type="file"
        multiple
        accept={ACCEPT}
        disabled={free === 0}
        aria-describedby="attachment-hint"
        onChange={handleChange}
      />
      <p id="attachment-hint" className={styles.hint}>
        Up to {MAX_FILES} files, 5 MB each
      </p>
      {free === 0 ? <p>Limit of {MAX_FILES} files reached.</p> : null}
    </div>
  );
}
