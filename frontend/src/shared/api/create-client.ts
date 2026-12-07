import type { z } from "zod";
import { createExecute } from "./execute";
import { expectNoContent, parseBody } from "./parse-body";
import type { Method, RequestOptions, Transport } from "./types";

/** The two calls the app uses, bound to one transport. */
export function createClient(transport: Transport) {
  const execute = createExecute(transport);

  /** Call the API and parse the JSON answer with `schema`. */
  async function request<S extends z.ZodType>(
    method: Method,
    path: string,
    schema: S,
    options: RequestOptions = {},
  ): Promise<z.infer<S>> {
    const res = await execute({ method, path, options });
    return parseBody(res, schema, options.signal);
  }

  /** Call the API where success has no body (204). */
  async function requestVoid(
    method: Method,
    path: string,
    options: RequestOptions = {},
  ): Promise<void> {
    expectNoContent(await execute({ method, path, options }));
  }

  return { request, requestVoid };
}
