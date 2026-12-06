import styles from "./AttachmentsEditor.module.css";

/** Why some picked files were not added (nothing was sent for them). */
export function RejectedFiles({ lines }: { lines: string[] }) {
  if (lines.length === 0) return null;
  return (
    <ul role="alert" className={styles.rejected}>
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}
