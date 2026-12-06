import { useEffect, useRef } from "react";
import type { SyntheticEvent } from "react";

/** Keeps a native <dialog> in step with a flag: `open` is the only thing
 *  that opens or closes it. Escape asks to cancel; the state decides, not the
 *  browser, so it cannot close while `busy` (a request is on its way). */
export function useModalDialog(
  open: boolean,
  busy: boolean,
  onCancel: () => void,
) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleCancel = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!busy) onCancel();
  };

  return { ref, handleCancel };
}
