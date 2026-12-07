import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useFormFailure } from "@/shared/hooks/use-form-failure";
import { registerSchema } from "../lib/register-schema";
import type { RegisterValues } from "../lib/register-schema";
import { toRegisterError } from "../lib/to-register-error";
import { useRegister } from "./use-register";

export function useRegisterForm() {
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: "", email: "", password: "" },
  });
  const mutation = useRegister();
  const { failure, waitLeft, record, clear } = useFormFailure(toRegisterError);

  const submit = form.handleSubmit((values) => {
    // one request at a time: a double click or Enter while sending is ignored
    if (mutation.isPending || waitLeft > 0) return;
    clear();
    mutation.mutate(values, {
      onError: (err) => {
        const next = record(err);
        if (next.kind !== "fields") return;
        for (const { field, message } of next.errors) {
          form.setError(field, { message });
        }
        const [first] = next.errors;
        if (first) form.setFocus(first.field);
      },
    });
  });

  return {
    form,
    submit,
    error: failure?.kind === "form" ? failure.message : null,
    busy: mutation.isPending,
    waiting: waitLeft > 0,
  };
}
