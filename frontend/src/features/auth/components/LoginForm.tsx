import { FormError } from "@/shared/components/FormError";
import { TextField } from "@/shared/components/TextField";
import { useLoginForm } from "../hooks/use-login-form";
import { SessionEndedNotice } from "./SessionEndedNotice";
import styles from "@/shared/components/form.module.css";

/** `sessionEnded`: the member was sent here by an expired session. The
 *  notice goes away at the first submit, so only the new answer shows. */
export function LoginForm({ sessionEnded }: { sessionEnded: boolean }) {
  const { form, submit, error, busy, waiting } = useLoginForm();
  const { register, formState } = form;
  return (
    <form onSubmit={submit} noValidate className={styles.form}>
      {sessionEnded && !formState.isSubmitted ? <SessionEndedNotice /> : null}
      <FormError message={error} />
      <TextField
        label="Username or email"
        autoComplete="username"
        error={formState.errors.identifier?.message}
        {...register("identifier")}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        error={formState.errors.password?.message}
        {...register("password")}
      />
      <button
        type="submit"
        className={styles.button}
        disabled={busy || waiting}
      >
        {busy ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
