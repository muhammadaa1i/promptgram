import type { Transport } from "./types";

/** The one place in the app that calls fetch (docs/frontend.md section 3). */
export const fetchTransport: Transport = (url, init) => fetch(url, init);
