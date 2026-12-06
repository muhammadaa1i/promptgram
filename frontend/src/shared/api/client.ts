import { createClient } from "./create-client";
import { fetchTransport } from "./transport";

// The one HTTP client (docs/frontend.md section 3): what the app imports.
// Relative URLs, CSRF, retry and the lost-session hook live in the files
// next to this one; this file only binds them to the real fetch.

const client = createClient(fetchTransport);

export const request = client.request;
export const requestVoid = client.requestVoid;
export { setUnauthorizedHandler } from "./unauthorized";
