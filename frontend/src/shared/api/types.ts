export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface RequestOptions {
  /** A plain object is sent as JSON; FormData is sent as is (uploads). */
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
}

/** One call to the API, before it is turned into an HTTP request. */
export interface HttpRequest {
  method: Method;
  path: string;
  options: RequestOptions;
}

/** Shaped like fetch, so tests can hand in a fake and need no network. */
export type Transport = (url: string, init: RequestInit) => Promise<Response>;
