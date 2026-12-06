import type { ApiError } from "./errors";

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

/** The app registers what a lost session does (clear ["me"], go to login). */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler;
}

/** /auth/me answering 401 just means "visitor"; a bad login is not a lost
 *  session either. Any other 401 is. */
export function isSessionLost(path: string, error: ApiError): boolean {
  return error.code === "unauthorized" && path !== "/auth/me";
}

export function notifyIfSessionLost(path: string, error: ApiError): void {
  if (isSessionLost(path, error)) onUnauthorized?.();
}
