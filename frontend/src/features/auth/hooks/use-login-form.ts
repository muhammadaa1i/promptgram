import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { loginSchema } from "../lib/login-schema";
import type { LoginValues } from "../lib/login-schema";
import { toLoginError } from "../lib/to-login-error";
import { useRateLimitWait } from "@/shared/hooks/use-rate-limit-wait";
import { useLogin } from "./use-login";

export function useLoginForm() {
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "" },
  });
  const mutation = useLogin();
  const wait = useRateLimitWait();

  const submit = form.handleSubmit((values) => {
    // one request at a time: a double click or Enter while sending is ignored
    if (mutation.isPending || wait.left > 0) return;
    mutation.mutate(values, {
      onError: (err) => {
        wait.onError(err);
        form.resetField("password");
        form.setFocus("password");
      },
    });
  });

  const error = mutation.isError
    ? toLoginError(mutation.error, wait.left)
    : null;
  return {
    form,
    submit,
    error,
    busy: mutation.isPending,
    waiting: wait.left > 0,
  };
}
