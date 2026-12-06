import type { ComponentProps } from "react";
import styles from "./form.module.css";

interface TextAreaFieldProps extends ComponentProps<"textarea"> {
  label: string;
  error?: string | undefined;
}

/** A labelled multi-line input; the error text is linked to it. */
export function TextAreaField({
  label,
  error,
  id,
  ...input
}: TextAreaFieldProps) {
  const inputId = id ?? `field-${input.name}`;
  const errorId = `${inputId}-error`;
  return (
    <div className={styles.field}>
      <label htmlFor={inputId}>{label}</label>
      <textarea
        {...input}
        id={inputId}
        className={styles.input}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error ? (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
