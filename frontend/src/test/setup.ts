import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "@/test/msw-server";
import { withMultipart } from "@/test/multipart";

// Node's fetch needs absolute URLs; the app only uses relative ones.
const nodeFetch = globalThis.fetch;
globalThis.fetch = (input, init) =>
  nodeFetch(
    typeof input === "string" ? new URL(input, location.href) : input,
    init,
  );

beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
  // jsdom's File does not work with Node's fetch either. This wrapper sits
  // outside MSW and turns an upload body into multipart bytes, as a browser
  // would send it.
  const mswFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) =>
    mswFetch(
      input,
      init?.body instanceof FormData ? await withMultipart(init) : init,
    );
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());

// jsdom has no <dialog> methods; this is the small part the app uses.
HTMLDialogElement.prototype.showModal ??= function showModal() {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close ??= function close() {
  if (!this.hasAttribute("open")) return;
  this.removeAttribute("open");
  this.dispatchEvent(new Event("close"));
};
