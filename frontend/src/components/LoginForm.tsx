import { FormError } from "@/components/FormError";
import { TextField } from "@/components/TextField";
import { useLoginForm } from "@/hooks/use-login-form";
import styles from "./form.module.css";

export function LoginForm() {
  const { form, submit, error, busy, waiting } = useLoginForm();
  const { register, formState } = form;
  return (
    <form onSubmit={submit} noValidate className={styles.form}>
      <FormError message={error} />
      <TextField
        label="Username or email"
        autoComplete="username"
        error={formState.errors.login?.message}
        {...register("login")}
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
