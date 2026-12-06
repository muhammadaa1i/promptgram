import { useRef, useState } from "react";
import type { DeleteStep } from "@/shared/lib/delete-step";

/** Ask, do the work once, close when it worked. `run` does the work and
 *  throws when it fails; `messageFor` turns that into the dialog's text.
 *  The step says what the dialog shows (ConfirmDialog). After a success it
 *  stays locked (the thing is gone, a late click sends nothing) until the
 *  next `ask`; after a failure it unlocks so the member can try again. */
export function useConfirmFlow(
  run: () => Promise<void>,
  messageFor: (error: unknown) => string,
) {
  const [step, setStep] = useState<DeleteStep>({ kind: "closed" });
  const [busy, setBusy] = useState(false);
  // set at once, unlike state: a fast double click must make one request
  const sending = useRef(false);

  const confirm = () => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    run()
      .then(() => setStep({ kind: "closed" }))
      .catch((error: unknown) => {
        sending.current = false;
        setStep({ kind: "asking", error: messageFor(error) });
      })
      .finally(() => setBusy(false));
  };

  return {
    step,
    busy,
    ask: () => {
      sending.current = false;
      setStep({ kind: "asking", error: null });
    },
    cancel: () => setStep({ kind: "closed" }),
    confirm,
  };
}
