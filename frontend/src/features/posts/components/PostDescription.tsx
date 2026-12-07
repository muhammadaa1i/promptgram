import styles from "./PostDescription.module.css";

/** The author's description; nothing at all when there are none. */
export function PostDescription({
  description,
}: {
  description: string | null;
}) {
  if (description === null || description.trim() === "") return null;
  return (
    <section aria-labelledby="description-heading">
      <h2 id="description-heading" className={styles.heading}>
        Description
      </h2>
      <p className={styles.description}>{description}</p>
    </section>
  );
}
