import { request, requestVoid } from "@/shared/api/client";
import { ApiError } from "@/shared/api/errors";
import { renewCsrfToken } from "./renew-csrf-token";
import { userSchema } from "./user-schema";
import type { User } from "./user-schema";

export interface LoginBody {
  identifier: string;
  password: string;
}

export interface RegisterBody {
  username: string;
  email: string;
  password: string;
}

/** The member, or null for a visitor (401 is an answer here, not a failure). */
export async function fetchMe(): Promise<User | null> {
  try {
    return await request("GET", "/auth/me", userSchema);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null;
    throw err;
  }
}

// login and register start a new session and logout ends one: the old
// token is dead, so each asks for the new one (docs/api.md, "Auth").

export async function login(body: LoginBody): Promise<User> {
  const user = await request("POST", "/auth/login", userSchema, { body });
  await renewCsrfToken();
  return user;
}

export async function register(body: RegisterBody): Promise<User> {
  const user = await request("POST", "/auth/register", userSchema, { body });
  await renewCsrfToken();
  return user;
}

export async function logout(): Promise<void> {
  await requestVoid("POST", "/auth/logout");
  await renewCsrfToken();
}
