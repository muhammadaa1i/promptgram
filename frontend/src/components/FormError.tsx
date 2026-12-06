import styles from "./form.module.css";

/** The message above a form. Always mounted, so a screen reader announces
 *  the text when it appears. */
export function FormError({ message }: { message: string | null }) {
  return (
    <p role="alert" className={styles.error}>
      {message}
    </p>
  );
}
