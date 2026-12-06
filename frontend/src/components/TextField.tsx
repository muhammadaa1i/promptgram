import type { ComponentProps } from "react";
import styles from "./form.module.css";

interface TextFieldProps extends ComponentProps<"input"> {
  label: string;
  error?: string | undefined;
}

/** A labelled input; the error text is linked to it for screen readers. */
export function TextField({ label, error, id, ...input }: TextFieldProps) {
  const inputId = id ?? `field-${input.name}`;
  const errorId = `${inputId}-error`;
  return (
    <div className={styles.field}>
      <label htmlFor={inputId}>{label}</label>
      <input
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
