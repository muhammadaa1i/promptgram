import { request, requestVoid } from "@/shared/api/client";
import { clearCsrfToken, setCsrfToken } from "@/shared/api/csrf";
import { ApiError } from "@/shared/api/errors";
import { userSchema, userWithCsrfSchema } from "@/api/user-schema";
import type { User } from "@/api/user-schema";

export interface LoginBody {
  login: string;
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

// login and register start a new session: the old token is dead, so each
// stores the new one (docs/api.md, "Auth"). Logout answers 204 with no
// token: the old one is dropped and the client fetches a new one on its
// next write.

export async function login(body: LoginBody): Promise<User> {
  const out = await request("POST", "/auth/login", userWithCsrfSchema, {
    body,
  });
  setCsrfToken(out.csrf_token);
  return out.user;
}

export async function register(body: RegisterBody): Promise<User> {
  const out = await request("POST", "/auth/register", userWithCsrfSchema, {
    body,
  });
  setCsrfToken(out.csrf_token);
  return out.user;
}

export async function logout(): Promise<void> {
  await requestVoid("POST", "/auth/logout");
  clearCsrfToken();
}
