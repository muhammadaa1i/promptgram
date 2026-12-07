export interface EncodedBody {
  body: BodyInit | undefined;
  /** null: send no Content-Type (none, or the browser sets it). */
  contentType: string | null;
}

/** FormData goes as is (the browser sets the multipart boundary); any
 *  other value is sent as JSON. */
export function encodeBody(body: unknown): EncodedBody {
  if (body instanceof FormData) return { body, contentType: null };
  if (body === undefined) return { body: undefined, contentType: null };
  return { body: JSON.stringify(body), contentType: "application/json" };
}
