import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ApiError } from "@/shared/api/errors";
import { loginSchema } from "@/auth/login-schema";
import type { LoginValues } from "@/auth/login-schema";
import { toLoginError } from "@/auth/to-login-error";
import { useCooldown } from "@/shared/hooks/use-cooldown";
import { useLogin } from "@/hooks/use-login";

const DEFAULT_WAIT_SECONDS = 60;

export function useLoginForm() {
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { login: "", password: "" },
  });
  const mutation = useLogin();
  const cooldown = useCooldown();

  const submit = form.handleSubmit((values) => {
    // one request at a time: a double click or Enter while sending is ignored
    if (mutation.isPending || cooldown.left > 0) return;
    mutation.mutate(values, {
      onError: (err) => {
        if (err instanceof ApiError && err.code === "rate_limited") {
          cooldown.start(err.retryAfter ?? DEFAULT_WAIT_SECONDS);
        }
        form.resetField("password");
        form.setFocus("password");
      },
    });
  });

  const error = mutation.isError
    ? toLoginError(mutation.error, cooldown.left)
    : null;
  return {
    form,
    submit,
    error,
    busy: mutation.isPending,
    waiting: cooldown.left > 0,
  };
}
