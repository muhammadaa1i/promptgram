import { FormError } from "@/shared/components/FormError";
import { TextAreaField } from "@/shared/components/TextAreaField";
import type { Comment } from "../api/comment-schema";
import { useEditCommentForm } from "../hooks/use-edit-comment-form";
import styles from "./EditCommentForm.module.css";

interface EditCommentFormProps {
  comment: Comment;
  onSaved: () => void;
  onCancel: () => void;
  onStale: (message: string) => void;
}

function saveLabel(busy: boolean, waitLeft: number): string {
  if (busy) return "Saving…";
  return waitLeft > 0 ? `Wait ${waitLeft} s` : "Save";
}

/** The comment's text in a box, to change it in place. */
export function EditCommentForm({
  comment,
  onSaved,
  onCancel,
  onStale,
}: EditCommentFormProps) {
  const { form, submit, busy, waitLeft, canSave, error } = useEditCommentForm(
    comment,
    { onSaved, onStale },
  );
  const { register, formState } = form;
  return (
    <form
      onSubmit={submit}
      noValidate
      className={styles.form}
      aria-label={`Edit comment by ${comment.author.username}`}
    >
      <FormError message={error} />
      <TextAreaField
        label="Edit your comment"
        id={`edit-comment-${comment.id}`}
        rows={3}
        error={formState.errors.body?.message}
        {...register("body")}
      />
      <div className={styles.actions}>
        <button type="submit" disabled={busy || waitLeft > 0 || !canSave}>
          {saveLabel(busy, waitLeft)}
        </button>
        <button type="button" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  );
}
