import styles from "./PostNotes.module.css";

/** The author's notes; nothing at all when there are none. */
export function PostNotes({ notes }: { notes: string | null }) {
  if (notes === null || notes.trim() === "") return null;
  return (
    <section aria-labelledby="notes-heading">
      <h2 id="notes-heading" className={styles.heading}>
        Notes
      </h2>
      <p className={styles.notes}>{notes}</p>
    </section>
  );
}
