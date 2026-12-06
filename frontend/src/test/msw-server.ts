import { setupServer } from "msw/node";

// One server for all tests; each test adds its own handlers with
// `server.use(...)`, written against the shapes of docs/api.md.
export const server = setupServer();
