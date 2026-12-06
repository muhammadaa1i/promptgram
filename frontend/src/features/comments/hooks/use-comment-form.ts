import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { useForm } from "react-hook-form";
import { ApiError } from "@/shared/api/errors";
import { useCooldown } from "@/shared/hooks/use-cooldown";
import { commentFormSchema } from "../lib/comment-form-schema";
import type { CommentFormValues } from "../lib/comment-form-schema";
import { toCommentError } from "../lib/to-comment-error";
import { useAddComment } from "./use-add-comment";

const DEFAULT_WAIT_SECONDS = 60;
const LATER_NOTE = "Comment added. Load more to see it.";
const GONE_MESSAGE = "This post no longer exists";

/** The comment box: one request at a time, server errors under the box or
 *  above the form, a wait after a 429. The typed text stays on any failure
 *  and is emptied only once the comment is saved. */
export function useCommentForm(postId: number) {
  const form = useForm<CommentFormValues>({
    resolver: zodResolver(commentFormSchema),
    defaultValues: { body: "" },
  });
  const add = useAddComment(postId);
  const cooldown = useCooldown();
  // set at once, unlike state: a fast double click must make one request
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [lastError, setLastError] = useState<unknown>(null);

  const onValid = async ({ body }: CommentFormValues) => {
    if (sending.current || cooldown.left > 0) return;
    sending.current = true;
    setBusy(true);
    setNote(null);
    setLastError(null);
    try {
      const where = await add.mutateAsync(body);
      form.reset({ body: "" });
      if (where === "later") setNote(LATER_NOTE);
    } catch (err) {
      if (err instanceof ApiError && err.code === "rate_limited") {
        cooldown.start(err.retryAfter ?? DEFAULT_WAIT_SECONDS);
      }
      const failure = toCommentError(err, 1);
      if (failure.kind === "field") {
        form.setError("body", { message: failure.message });
        form.setFocus("body");
      } else {
        setLastError(err);
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  // the handler runs on submit only; it is not called while rendering
  const submit = (event?: FormEvent<HTMLFormElement>) =>
    form.handleSubmit(onValid)(event);

  const failure = lastError ? toCommentError(lastError, cooldown.left) : null;
  const message = failure?.kind === "form" ? failure.message : null;
  return {
    form,
    submit,
    busy,
    waitLeft: cooldown.left,
    error: failure?.kind === "gone" ? GONE_MESSAGE : message,
    note,
  };
}
