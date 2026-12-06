import { useRef, useState } from "react";
import type { FormEvent } from "react";
import type { UseFormReturn } from "react-hook-form";
import { ApiError } from "@/shared/api/errors";
import { useCooldown } from "@/shared/hooks/use-cooldown";
import type { PostFormValues } from "@/posts/post-form-schema";
import { toPostError } from "@/posts/to-post-error";

const DEFAULT_WAIT_SECONDS = 60;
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
  const cooldown = useCooldown();
  // set at once, unlike state: a fast double click must make one request
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [lastError, setLastError] = useState<unknown>(null);

  const onValid = async (values: PostFormValues) => {
    if (sending.current || cooldown.left > 0) return;
    sending.current = true;
    setBusy(true);
    setNotice(null);
    setLastError(null);
    let leaving = false;
    try {
      const result = await send(values);
      leaving = result === "sent";
      if (result === "nothing") setNotice(NOTHING_TO_SAVE);
    } catch (err) {
      if (err instanceof ApiError && err.code === "rate_limited") {
        cooldown.start(err.retryAfter ?? DEFAULT_WAIT_SECONDS);
      }
      const failure = toPostError(err, 1);
      if (failure.kind === "field") {
        form.setError(failure.field, { message: failure.message });
        form.setFocus(failure.field);
      } else {
        setLastError(err);
      }
    } finally {
      // after a save the screen is left: stay locked until it is gone
      if (!leaving) {
        sending.current = false;
        setBusy(false);
      }
    }
  };
  // the handler runs on submit only; it is not called while rendering
  const submit = (event?: FormEvent<HTMLFormElement>) =>
    form.handleSubmit(onValid)(event);

  const failure = lastError ? toPostError(lastError, cooldown.left) : null;
  return {
    submit,
    busy,
    waiting: cooldown.left > 0,
    error: failure?.kind === "form" ? failure.message : notice,
    blocked:
      failure?.kind === "forbidden" || failure?.kind === "gone"
        ? failure.kind
        : null,
  };
}
