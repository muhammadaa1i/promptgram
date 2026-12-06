import type { z } from "zod";
import {
  CSRF_HEADER,
  clearCsrfToken,
  csrfGeneration,
  getCsrfToken,
  setCsrfToken,
} from "@/api/csrf";
import { ApiError, isAbort, networkError, toApiError } from "@/api/errors";
import { csrfAnswerSchema } from "@/api/csrf-schema";

// The one HTTP client (docs/frontend.md section 3). The only place in the
// app that calls fetch. Relative URLs: nginx and the Vite proxy make the
// API same-origin, so the session cookie rides along.

const API_PREFIX = "/api/v1";

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

const WRITE_METHODS: ReadonlySet<Method> = new Set([
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
]);

export interface RequestOptions {
  /** A plain object is sent as JSON; FormData is sent as is (uploads). */
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

/** The app registers what a lost session does (clear ["me"], go to login). */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler;
}

function buildUrl(path: string, query: RequestOptions["query"]): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) params.set(key, String(value));
  }
  const qs = params.toString();
  return `${API_PREFIX}${path}${qs ? `?${qs}` : ""}`;
}

async function send(
  method: Method,
  path: string,
  options: RequestOptions,
  csrf: string | null,
): Promise<Response> {
  const headers = new Headers({ Accept: "application/json" });
  let body: BodyInit | undefined;
  if (options.body instanceof FormData) {
    body = options.body; // the browser sets the multipart boundary
  } else if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }
  if (csrf !== null) headers.set(CSRF_HEADER, csrf);
  try {
    return await fetch(buildUrl(path, options.query), {
      method,
      headers,
      body,
      credentials: "same-origin",
      signal: options.signal ?? null,
    });
  } catch (err) {
    if (isAbort(err, options.signal)) throw err;
    throw networkError();
  }
}

async function parseBody<S extends z.ZodType>(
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

let pendingToken: Promise<string> | null = null;

async function fetchToken(): Promise<string> {
  const before = csrfGeneration();
  const res = await send("GET", "/auth/csrf", {}, null);
  if (!res.ok) throw await toApiError(res);
  const { csrf_token } = await parseBody(res, csrfAnswerSchema);
  // A login, register or logout answer landed while this fetch was on its
  // way: that token is newer, so this one must not replace it.
  if (csrfGeneration() !== before) return getCsrfToken() ?? csrf_token;
  setCsrfToken(csrf_token);
  return csrf_token;
}

/** The token in memory, or one fetched now. Parallel writes share one fetch
 *  (and no caller's abort can cancel it for the others). */
async function csrfToken(): Promise<string> {
  const known = getCsrfToken();
  if (known !== null) return known;
  pendingToken ??= fetchToken().finally(() => {
    pendingToken = null;
  });
  return pendingToken;
}

function notifyIfSessionLost(path: string, error: ApiError): void {
  // /auth/me answering 401 just means "visitor"; a bad login is not a lost
  // session either. Any other 401 is.
  if (error.code === "unauthorized" && path !== "/auth/me") onUnauthorized?.();
}

/** The token for a write; a 401 on the way is a lost session like any. */
async function tokenFor(path: string): Promise<string> {
  try {
    return await csrfToken();
  } catch (err) {
    if (err instanceof ApiError) notifyIfSessionLost(path, err);
    throw err;
  }
}

async function execute(
  method: Method,
  path: string,
  options: RequestOptions,
): Promise<Response> {
  const write = WRITE_METHODS.has(method);
  const attempt = async () =>
    send(method, path, options, write ? await tokenFor(path) : null);

  let res = await attempt();
  if (res.ok) return res;
  let error = await toApiError(res, options.signal);
  if (write && error.code === "csrf_failed") {
    // The token is stale (new session elsewhere): get a new one, once.
    clearCsrfToken();
    res = await attempt();
    if (res.ok) return res;
    error = await toApiError(res, options.signal);
  }
  notifyIfSessionLost(path, error);
  throw error;
}

/** Call the API and parse the JSON answer with `schema`. */
export async function request<S extends z.ZodType>(
  method: Method,
  path: string,
  schema: S,
  options: RequestOptions = {},
): Promise<z.infer<S>> {
  const res = await execute(method, path, options);
  return parseBody(res, schema, options.signal);
}

/** Call the API where success has no body (204). */
export async function requestVoid(
  method: Method,
  path: string,
  options: RequestOptions = {},
): Promise<void> {
  const res = await execute(method, path, options);
  if (res.status !== 204) {
    throw new ApiError(res.status, "invalid_response", "Unexpected answer");
  }
}
