import { request } from "@/api/client";
import { setCsrfToken } from "@/api/csrf";
import { ApiError } from "@/api/errors";
import {
  csrfAnswerSchema,
  userSchema,
  userWithCsrfSchema,
} from "@/api/schemas";
import type { User } from "@/api/schemas";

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

// login, register and logout start a new session: the old token is dead,
// so each stores the new one (docs/api.md, "Auth").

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
  const out = await request("POST", "/auth/logout", csrfAnswerSchema);
  setCsrfToken(out.csrf_token);
}
