import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import type { FormEvent } from "react";
import { useForm } from "react-hook-form";
import { useFormFailure } from "@/shared/hooks/use-form-failure";
import { useSendGuard } from "@/shared/hooks/use-send-guard";
import { commentFormSchema } from "../lib/comment-form-schema";
import type { CommentFormValues } from "../lib/comment-form-schema";
import { toCommentError } from "../lib/to-comment-error";
import { useAddComment } from "./use-add-comment";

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
  const guard = useSendGuard();
  const { failure, waitLeft, record, clear } = useFormFailure(toCommentError);
  const [note, setNote] = useState<string | null>(null);

  const onValid = async ({ body }: CommentFormValues) => {
    if (waitLeft > 0 || !guard.begin()) return;
    setNote(null);
    clear();
    try {
      const where = await add.mutateAsync(body);
      form.reset({ body: "" });
      if (where === "later") setNote(LATER_NOTE);
    } catch (err) {
      const next = record(err);
      if (next.kind === "field") {
        form.setError("body", { message: next.message });
        form.setFocus("body");
      }
    } finally {
      guard.end();
    }
  };
  // the handler runs on submit only; it is not called while rendering
  const submit = (event?: FormEvent<HTMLFormElement>) =>
    form.handleSubmit(onValid)(event);

  return {
    form,
    submit,
    busy: guard.busy,
    waitLeft,
    error: formError(failure),
    note,
  };
}

function formError(failure: ReturnType<typeof toCommentError> | null) {
  if (failure?.kind === "gone") return GONE_MESSAGE;
  return failure?.kind === "form" ? failure.message : null;
}
