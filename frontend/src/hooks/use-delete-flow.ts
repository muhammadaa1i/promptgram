import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { ApiError } from "@/api/errors";
import { deleteMessage } from "@/hooks/delete-message";
import { useDeletePost } from "@/hooks/use-delete-post";

export type DeleteStep =
  { kind: "closed" } | { kind: "asking"; error: string | null };

/** Ask, send, then leave for the feed. The step says what the dialog shows. */
export function useDeleteFlow(id: number, author: string) {
  const navigate = useNavigate();
  const remove = useDeletePost(id, author);
  const [step, setStep] = useState<DeleteStep>({ kind: "closed" });
  // set at once, unlike the mutation state, which lags a render behind:
  // a fast double click must make one request
  const sending = useRef(false);

  const leave = () => navigate("/", { replace: true });

  const confirm = () => {
    if (sending.current) return;
    sending.current = true;
    remove.mutate(undefined, {
      onSuccess: leave,
      onError: (err) => {
        sending.current = false;
        if (err instanceof ApiError && err.status === 404) leave();
        else setStep({ kind: "asking", error: deleteMessage(err) });
      },
    });
  };

  return {
    step,
    busy: remove.isPending,
    ask: () => setStep({ kind: "asking", error: null }),
    cancel: () => setStep({ kind: "closed" }),
    confirm,
  };
}
