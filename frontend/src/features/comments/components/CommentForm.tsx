import { FormError } from "@/shared/components/FormError";
import { TextAreaField } from "@/shared/components/TextAreaField";
import { useCommentForm } from "../hooks/use-comment-form";
import styles from "./CommentForm.module.css";

function buttonLabel(busy: boolean, waitLeft: number): string {
  if (busy) return "Adding…";
  return waitLeft > 0 ? `Wait ${waitLeft} s` : "Add comment";
}

/** The box under the post to write a comment. */
export function CommentForm({ postId }: { postId: number }) {
  const { form, submit, busy, waitLeft, error, note } = useCommentForm(postId);
  const { register, formState } = form;
  return (
    <form onSubmit={submit} noValidate className={styles.form}>
      <FormError message={error} />
      <TextAreaField
        label="Add a comment"
        rows={3}
        error={formState.errors.body?.message}
        {...register("body")}
      />
      {note ? <p role="status">{note}</p> : null}
      <button type="submit" disabled={busy || waitLeft > 0}>
        {buttonLabel(busy, waitLeft)}
      </button>
    </form>
  );
}
