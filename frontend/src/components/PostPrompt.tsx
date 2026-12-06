import type { RefObject } from "react";
import styles from "./PostPrompt.module.css";

interface PostPromptProps {
  text: string;
  /** Lets the copy button select the text when copying fails. */
  target: RefObject<HTMLDivElement | null>;
}

/** The prompt as typed: spaces and line breaks kept, shown as text only. */
export function PostPrompt({ text, target }: PostPromptProps) {
  return (
    <section aria-labelledby="prompt-heading">
      <h2 id="prompt-heading" className={styles.heading}>
        Prompt
      </h2>
      <div ref={target} className={styles.prompt}>
        {text}
      </div>
    </section>
  );
}
