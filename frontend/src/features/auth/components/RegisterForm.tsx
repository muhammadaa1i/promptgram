import { FormError } from "@/shared/components/FormError";
import { TextField } from "@/shared/components/TextField";
import { useRegisterForm } from "../hooks/use-register-form";
import styles from "@/shared/components/form.module.css";

export function RegisterForm() {
  const { form, submit, error, busy, waiting } = useRegisterForm();
  const { register, formState } = form;
  return (
    <form onSubmit={submit} noValidate className={styles.form}>
      <FormError message={error} />
      <TextField
        label="Username"
        autoComplete="username"
        error={formState.errors.username?.message}
        {...register("username")}
      />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        error={formState.errors.email?.message}
        {...register("email")}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="new-password"
        error={formState.errors.password?.message}
        {...register("password")}
      />
      <button
        type="submit"
        className={styles.button}
        disabled={busy || waiting}
      >
        {busy ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
