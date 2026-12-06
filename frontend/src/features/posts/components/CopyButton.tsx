import type { RefObject } from "react";
import { useCopyPrompt } from "../hooks/use-copy-prompt";
import type { CopyState } from "../hooks/use-copy-prompt";

interface CopyButtonProps {
  text: string;
  /** The element showing the text, selected when copying fails. */
  target: RefObject<HTMLElement | null>;
}

function message(state: CopyState): string {
  switch (state.kind) {
    case "idle":
      return "";
    case "copied":
      return "Copied";
    case "press":
      return "Press Ctrl+C";
    default: {
      const unreachable: never = state;
      return unreachable;
    }
  }
}

export function CopyButton({ text, target }: CopyButtonProps) {
  const { state, copy } = useCopyPrompt(text, target);
  return (
    <span>
      <button type="button" onClick={() => void copy()}>
        Copy prompt
      </button>
      <span role="status">{message(state)}</span>
    </span>
  );
}
