import { useRef, useState } from "react";
import type { DeleteStep } from "@/shared/lib/delete-step";

/** Ask, do the work once, close when it worked. `run` does the work and
 *  throws when it fails; `messageFor` turns that into the dialog's text.
 *  The step says what the dialog shows (ConfirmDialog). */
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
      .catch((error: unknown) =>
        setStep({ kind: "asking", error: messageFor(error) }),
      )
      .finally(() => {
        sending.current = false;
        setBusy(false);
      });
  };

  return {
    step,
    busy,
    ask: () => setStep({ kind: "asking", error: null }),
    cancel: () => setStep({ kind: "closed" }),
    confirm,
  };
}
