import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ApiError } from "@/shared/api/errors";
import { registerSchema } from "@/auth/register-schema";
import type { RegisterValues } from "@/auth/register-schema";
import { toRegisterError } from "@/auth/to-register-error";
import { useCooldown } from "@/shared/hooks/use-cooldown";
import { useRegister } from "@/hooks/use-register";

const DEFAULT_WAIT_SECONDS = 60;

export function useRegisterForm() {
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: "", email: "", password: "" },
  });
  const mutation = useRegister();
  const cooldown = useCooldown();
  const [lastError, setLastError] = useState<unknown>(null);

  const submit = form.handleSubmit((values) => {
    // one request at a time: a double click or Enter while sending is ignored
    if (mutation.isPending || cooldown.left > 0) return;
    setLastError(null);
    mutation.mutate(values, {
      onError: (err) => {
        if (err instanceof ApiError && err.code === "rate_limited") {
          cooldown.start(err.retryAfter ?? DEFAULT_WAIT_SECONDS);
        }
        const failure = toRegisterError(err, 1);
        if (failure.kind === "field") {
          form.setError(failure.field, { message: failure.message });
          form.setFocus(failure.field);
        } else {
          setLastError(err);
        }
      },
    });
  });

  const failure = lastError ? toRegisterError(lastError, cooldown.left) : null;
  return {
    form,
    submit,
    error: failure?.kind === "form" ? failure.message : null,
    busy: mutation.isPending,
    waiting: cooldown.left > 0,
  };
}
