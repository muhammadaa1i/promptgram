import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useFormFailure } from "@/shared/hooks/use-form-failure";
import { useSendGuard } from "@/shared/hooks/use-send-guard";
import type { Comment } from "../api/comment-schema";
import { commentFormSchema } from "../lib/comment-form-schema";
import type { CommentFormValues } from "../lib/comment-form-schema";
import { canSaveEdit } from "../lib/edit-state";
import { toCommentEditError } from "../lib/to-comment-edit-error";
import { useUpdateComment } from "./use-update-comment";

interface EditCallbacks {
  /** the text is saved */
  onSaved: () => void;
  /** 403 or 404: the comment is not the member's to edit (any more) */
  onStale: (message: string) => void;
}

/** The edit box of one comment. `comment` is what it starts from; a refetch
 *  while typing does not move it. One request at a time. Any failure keeps
 *  the typed text; only a save closes the box (or a 403 / 404, which hands
 *  the message up because the comment may be gone with this box). */
export function useEditCommentForm(
  comment: Comment,
  { onSaved, onStale }: EditCallbacks,
) {
  const [saved] = useState(comment.body);
  const form = useForm<CommentFormValues>({
    resolver: zodResolver(commentFormSchema),
    defaultValues: { body: saved },
  });
  const update = useUpdateComment(comment.post_id);
  const guard = useSendGuard();
  const { failure, waitLeft, record, clear } =
    useFormFailure(toCommentEditError);
  const typed = useWatch({ control: form.control, name: "body" });
  const { setFocus } = form;
  // the box opens with the cursor in it
  useEffect(() => setFocus("body"), [setFocus]);

  const onValid = async ({ body }: CommentFormValues) => {
    if (waitLeft > 0 || !canSaveEdit(body, saved) || !guard.begin()) return;
    clear();
    try {
      await update.mutateAsync({ id: comment.id, body });
      onSaved();
    } catch (err) {
      const next = record(err);
      if (next.kind === "stale") onStale(next.message);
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
    canSave: canSaveEdit(typed, saved),
    error: failure?.kind === "form" ? failure.message : null,
  };
}
