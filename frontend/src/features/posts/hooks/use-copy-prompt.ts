import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { copyText } from "../lib/copy-text";
import { selectContents } from "../lib/select-contents";

export type CopyState =
  { kind: "idle" } | { kind: "copied" } | { kind: "press" };

const COPIED_MS = 2000;
const PRESS_MS = 5000;

/** `target` is the on-screen prompt, selected when copying fails. */
export function useCopyPrompt(
  text: string,
  target: RefObject<HTMLElement | null>,
) {
  const [state, setState] = useState<CopyState>({ kind: "idle" });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = () => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  const copy = useCallback(async () => {
    stop();
    const ok = await copyText(text);
    if (!ok && target.current) selectContents(target.current);
    setState(ok ? { kind: "copied" } : { kind: "press" });
    timer.current = setTimeout(
      () => setState({ kind: "idle" }),
      ok ? COPIED_MS : PRESS_MS,
    );
  }, [text, target]);

  return { state, copy };
}
