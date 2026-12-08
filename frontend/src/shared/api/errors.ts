import { z } from "zod";

// Codes from docs/api.md plus three the client itself raises.
const API_ERROR_CODES = [
  "unauthorized",
  "invalid_credentials",
  "csrf_failed",
  "forbidden",
  "not_found",
  "method_not_allowed",
  "conflict",
  "validation_error",
  "rate_limited",
  "payload_too_large",
  "unsupported_file_type",
  "file_too_large",
  "attachment_limit",
  "internal_error",
  "db_unavailable",
  "network_error",
  "invalid_response",
  "unknown",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

const knownCodes: ReadonlySet<string> = new Set(API_ERROR_CODES);

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  /** Field -> reason of a 409 or 422 ({} when the answer names none). */
  readonly fields: Readonly<Record<string, string>>;
  /** The first field of `fields`, for callers that know only one. */
  readonly field: string | null;
  /** Seconds from the Retry-After header of a 429. */
  readonly retryAfter: number | null;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    extra: {
      fields?: Readonly<Record<string, string>>;
      retryAfter?: number | null;
    } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = extra.fields ?? {};
    this.field = Object.keys(this.fields)[0] ?? null;
    this.retryAfter = extra.retryAfter ?? null;
  }
}

// {"error": {code, message, fields?}} (docs/api.md, "Errors")
const errorBodySchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
  }),
});

function codeForStatus(status: number): ApiErrorCode {
  if (status === 401) return "unauthorized";
  if (status === 404) return "not_found";
  if (status === 413) return "payload_too_large";
  if (status === 429) return "rate_limited";
  if (status >= 500) return "internal_error";
  return "unknown";
}

function parseRetryAfter(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value.trim())) return null;
  return Number(value);
}

// By name, not instanceof: the DOMException class differs between realms.
export function isAbort(err: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) return true;
  return err instanceof Error && err.name === "AbortError";
}

/** Build the error for a non-2xx answer; a body that is not ours (a proxy
 *  page, say) still gives a usable error from the status alone. */
export async function toApiError(
  res: Response,
  signal?: AbortSignal,
): Promise<ApiError> {
  const retryAfter = parseRetryAfter(res.headers.get("Retry-After"));
  let body: unknown = null;
  try {
    body = await res.json();
  } catch (err) {
    // a cancelled call stays cancelled; anything else that is not JSON
    // falls through to the status-based error
    if (isAbort(err, signal)) throw err;
  }
  const parsed = errorBodySchema.safeParse(body);
  if (!parsed.success) {
    const message = `Request failed (${res.status})`;
    return new ApiError(res.status, codeForStatus(res.status), message, {
      retryAfter,
    });
  }
  const { code, message, fields } = parsed.data.error;
  return new ApiError(
    res.status,
    knownCodes.has(code) ? (code as ApiErrorCode) : "unknown",
    message,
    { fields, retryAfter },
  );
}

export function networkError(): ApiError {
  return new ApiError(0, "network_error", "Could not reach the server");
}
