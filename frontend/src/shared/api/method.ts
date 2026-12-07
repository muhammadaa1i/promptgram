import type { Method } from "./types";

const WRITE_METHODS: ReadonlySet<Method> = new Set([
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
]);

/** A write needs a CSRF token; a read does not. */
export function isWrite(method: Method): boolean {
  return WRITE_METHODS.has(method);
}
