import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { searchPath } from "../lib/search-query";

export const SEARCH_ROUTE = "/search";
/** Typing on the results screen updates them after this pause (ms). */
export const TYPING_PAUSE = 300;

/** The box in the header. The address is the truth: the box shows the `q`
 *  of /search and follows it (back button). Enter always goes to the
 *  results. On the results screen typing goes there too, after a pause,
 *  replacing the entry so Back does not step through every letter. */
export function useSearchBox() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const onResults = pathname === SEARCH_ROUTE;
  const addressText = onResults ? (params.get("q") ?? "") : "";

  const [text, setText] = useState(addressText);
  const [seen, setSeen] = useState(addressText);
  // the address moved on its own: show it (adjusting state while rendering)
  if (addressText !== seen) {
    setSeen(addressText);
    if (addressText !== text.trim()) setText(addressText);
  }

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // a pending update must not drag the member back after they left
  useEffect(() => () => clearTimeout(timer.current), [pathname]);

  const onChange = (value: string) => {
    setText(value);
    clearTimeout(timer.current);
    if (!onResults) return;
    timer.current = setTimeout(() => {
      void navigate(searchPath(value), { replace: true });
    }, TYPING_PAUSE);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearTimeout(timer.current);
    void navigate(searchPath(text), { replace: onResults });
  };
  return { text, onChange, submit };
}
