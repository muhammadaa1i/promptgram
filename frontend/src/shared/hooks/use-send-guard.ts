import { useRef, useState } from "react";

/** One request at a time. `begin()` says whether this one may start (false
 *  while another is on its way); `end()` frees the guard. `busy` is for the
 *  view. The ref is set at once, unlike state, so a fast double click makes
 *  one request. */
export function useSendGuard() {
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);

  const begin = () => {
    if (sending.current) return false;
    sending.current = true;
    setBusy(true);
    return true;
  };
  const end = () => {
    sending.current = false;
    setBusy(false);
  };
  return { busy, begin, end };
}
