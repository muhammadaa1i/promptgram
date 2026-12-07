import { useState } from "react";
import type { FormEvent } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useFormFailure } from "@/shared/hooks/use-form-failure";
import { useSendGuard } from "@/shared/hooks/use-send-guard";
import type { PostFormValues } from "../lib/post-form-schema";
import { toPostError } from "../lib/to-post-error";

const NOTHING_TO_SAVE = "Nothing to save.";

/** "nothing": there was nothing to send, so no request was made. */
export type SendResult = "sent" | "nothing";

/** Submit logic shared by the new and edit forms: one request at a time,
 *  server errors under the right input or above the form, a wait after a
 *  429. `send` makes the request (and leaves the screen when it worked). */
export function usePostSubmit(
  form: UseFormReturn<PostFormValues>,
  send: (values: PostFormValues) => Promise<SendResult>,
) {
  const guard = useSendGuard();
  const { failure, waitLeft, record, clear } = useFormFailure(toPostError);
  const [notice, setNotice] = useState<string | null>(null);

  const onValid = async (values: PostFormValues) => {
    if (waitLeft > 0 || !guard.begin()) return;
    setNotice(null);
    clear();
    let leaving = false;
    try {
      const result = await send(values);
      leaving = result === "sent";
      if (result === "nothing") setNotice(NOTHING_TO_SAVE);
    } catch (err) {
      const next = record(err);
      if (next.kind === "fields") {
        for (const { field, message } of next.errors) {
          form.setError(field, { message });
        }
        const [first] = next.errors;
        if (first) form.setFocus(first.field);
      }
    } finally {
      // after a save the screen is left: stay locked until it is gone
      if (!leaving) guard.end();
    }
  };
  // the handler runs on submit only; it is not called while rendering
  const submit = (event?: FormEvent<HTMLFormElement>) =>
    form.handleSubmit(onValid)(event);

  return {
    submit,
    busy: guard.busy,
    waiting: waitLeft > 0,
    error: failure?.kind === "form" ? failure.message : notice,
    blocked:
      failure?.kind === "forbidden" || failure?.kind === "gone"
        ? failure.kind
        : null,
  };
}
