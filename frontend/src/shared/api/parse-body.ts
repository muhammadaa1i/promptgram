import type { z } from "zod";
import { ApiError, isAbort } from "./errors";

/** Read the JSON answer and check it with `schema`. */
export async function parseBody<S extends z.ZodType>(
  res: Response,
  schema: S,
  signal?: AbortSignal,
): Promise<z.infer<S>> {
  let data: unknown;
  try {
    data = await res.json();
  } catch (err) {
    if (isAbort(err, signal)) throw err;
    throw new ApiError(res.status, "invalid_response", "Unreadable answer");
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new ApiError(res.status, "invalid_response", "Unexpected answer");
  }
  return parsed.data;
}

/** For calls where success has no body (204). */
export function expectNoContent(res: Response): void {
  if (res.status !== 204) {
    throw new ApiError(res.status, "invalid_response", "Unexpected answer");
  }
}
