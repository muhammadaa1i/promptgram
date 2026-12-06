import { buildUrl } from "./build-url";
import { CSRF_HEADER } from "./csrf";
import { encodeBody } from "./encode-body";
import { isAbort, networkError } from "./errors";
import type { HttpRequest, Transport } from "./types";

/** One HTTP attempt. An abort passes through; any other failure to reach
 *  the server becomes a `network_error`. */
export async function send(
  transport: Transport,
  { method, path, options }: HttpRequest,
  csrf: string | null,
): Promise<Response> {
  const headers = new Headers({ Accept: "application/json" });
  const { body, contentType } = encodeBody(options.body);
  if (contentType !== null) headers.set("Content-Type", contentType);
  if (csrf !== null) headers.set(CSRF_HEADER, csrf);
  try {
    return await transport(buildUrl(path, options.query), {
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
