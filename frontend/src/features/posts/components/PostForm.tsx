import type { FormEventHandler } from "react";
import { Link } from "react-router";
import type { UseFormReturn } from "react-hook-form";
import { FormError } from "@/shared/components/FormError";
import { TextAreaField } from "@/shared/components/TextAreaField";
import { TextField } from "@/shared/components/TextField";
import type { PostFormValues } from "../lib/post-form-schema";
import styles from "./PostForm.module.css";

interface PostFormProps {
  form: UseFormReturn<PostFormValues>;
  submit: FormEventHandler<HTMLFormElement>;
  error: string | null;
  busy: boolean;
  waiting: boolean;
  submitLabel: string;
  busyLabel: string;
  cancelTo: string;
}

/** The fields of a post, for a new one and for an edit. */
export function PostForm({
  form,
  submit,
  error,
  busy,
  waiting,
  submitLabel,
  busyLabel,
  cancelTo,
}: PostFormProps) {
  const { register, formState } = form;
  const { errors } = formState;
  return (
    <form onSubmit={submit} noValidate className={styles.form}>
      <FormError message={error} />
      <TextField
        label="Title"
        error={errors.title?.message}
        {...register("title")}
      />
      <TextField
        label="Model (optional)"
        error={errors.model?.message}
        {...register("model")}
      />
      <TextAreaField
        label="Prompt"
        rows={10}
        error={errors.prompt?.message}
        {...register("prompt")}
      />
      <TextAreaField
        label="Description (optional)"
        rows={4}
        error={errors.description?.message}
        {...register("description")}
      />
      <div className={styles.buttons}>
        <button type="submit" disabled={busy || waiting}>
          {busy ? busyLabel : submitLabel}
        </button>
        <Link to={cancelTo}>Cancel</Link>
      </div>
    </form>
  );
}
