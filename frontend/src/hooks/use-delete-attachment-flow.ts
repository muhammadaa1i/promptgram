import { useRef, useState } from "react";
import { ApiError } from "@/shared/api/errors";
import { deleteAttachmentMessage } from "@/hooks/delete-attachment-message";
import type { DeleteStep } from "@/shared/lib/delete-step";
import { useDeleteAttachment } from "@/hooks/use-delete-attachment";

/** Ask, send, close. The step says what the dialog shows. */
export function useDeleteAttachmentFlow(postId: number, id: number) {
  const remove = useDeleteAttachment(postId, id);
  const [step, setStep] = useState<DeleteStep>({ kind: "closed" });
  // set at once, unlike the mutation state, which lags a render behind:
  // a fast double click must make one request
  const sending = useRef(false);

  const close = () => setStep({ kind: "closed" });

  const confirm = () => {
    if (sending.current) return;
    sending.current = true;
    remove.mutate(undefined, {
      onSuccess: close,
      onError: (err) => {
        sending.current = false;
        if (err instanceof ApiError && err.status === 404) close();
        else setStep({ kind: "asking", error: deleteAttachmentMessage(err) });
      },
    });
  };

  return {
    step,
    busy: remove.isPending,
    ask: () => setStep({ kind: "asking", error: null }),
    cancel: close,
    confirm,
  };
}
