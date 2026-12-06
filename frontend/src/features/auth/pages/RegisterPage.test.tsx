import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { anna, useSession } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { renderApp } from "@/test/render";
import { errorBody } from "@/test/error-body";

const API = "/api/v1";

function registerHandler(
  respond: () => Response = () =>
    HttpResponse.json({ user: anna, csrf_token: "t" }, { status: 201 }),
) {
  const bodies: unknown[] = [];
  server.use(
    http.get(`${API}/auth/csrf`, () => HttpResponse.json({ csrf_token: "t0" })),
    http.post(`${API}/auth/register`, async ({ request }) => {
      bodies.push(await request.json());
      return respond();
    }),
  );
  return bodies;
}

const failure =
  (status: number, code: string, field?: string, headers = {}) =>
  () =>
    HttpResponse.json(
      errorBody(code, "api text", field ? { [field]: "api text" } : undefined),
      { status, headers },
    );

async function fill(username: string, email: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("Username"), username);
  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), password);
  return user;
}

const submit = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: "Create account" }));

describe("RegisterPage", () => {
  it("registers and lands on the feed, ignoring next", async () => {
    useSession(null);
    const bodies = registerHandler();
    renderApp("/register?next=%2Fposts%2F5");
    await submit(await fill(" anna ", "anna@example.com", "secret-pass"));
    expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe(
      "Feed",
    );
    expect(bodies).toEqual([
      { username: "anna", email: "anna@example.com", password: "secret-pass" },
    ]);
  });

  it("checks the fields before sending anything", async () => {
    useSession(null);
    const bodies = registerHandler();
    renderApp("/register");
    await submit(await fill("ab", "nope", "short"));
    expect(screen.getByLabelText("Username")).toHaveAccessibleDescription(
      "Use 3 to 30 characters",
    );
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
      "Enter a valid email",
    );
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(
      "Use 8 to 128 characters",
    );
    expect(bodies).toHaveLength(0);
  });

  it("409 on username: under the input, clears when fixed", async () => {
    useSession(null);
    const bodies = registerHandler(failure(409, "conflict", "username"));
    renderApp("/register");
    const user = await fill("anna", "anna@example.com", "secret-pass");
    await submit(user);
    expect(await screen.findByText("This username is taken")).toBeVisible();
    expect(screen.getByLabelText("Username")).toHaveFocus();
    expect(screen.getByLabelText("Password")).toHaveValue("secret-pass");
    await user.type(screen.getByLabelText("Username"), "2");
    await waitFor(() =>
      expect(screen.queryByText("This username is taken")).toBeNull(),
    );
    expect(bodies).toHaveLength(1);
  });

  it("409 on email shows under the email input", async () => {
    useSession(null);
    registerHandler(failure(409, "conflict", "email"));
    renderApp("/register");
    await submit(await fill("anna", "anna@example.com", "secret-pass"));
    await screen.findByText("An account with this email already exists");
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
      "An account with this email already exists",
    );
  });

  it("422 with a field shows the API text under it", async () => {
    useSession(null);
    registerHandler(failure(422, "validation_error", "password"));
    renderApp("/register");
    await submit(await fill("anna", "anna@example.com", "secret-pass"));
    expect(await screen.findByText("api text")).toHaveAttribute(
      "id",
      "field-password-error",
    );
  });

  it("429: shows the wait and disables the button", async () => {
    useSession(null);
    registerHandler(
      failure(429, "rate_limited", undefined, { "Retry-After": "30" }),
    );
    renderApp("/register");
    await submit(await fill("anna", "anna@example.com", "secret-pass"));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /Too many attempts. Try again in \d+ s./,
    );
    expect(
      screen.getByRole("button", { name: "Create account" }),
    ).toBeDisabled();
  });

  it("network failure: says so, keeps what was typed", async () => {
    useSession(null);
    registerHandler(() => HttpResponse.error());
    renderApp("/register");
    await submit(await fill("anna", "anna@example.com", "secret-pass"));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Cannot reach the server. Try again.",
    );
    expect(screen.getByLabelText("Username")).toHaveValue("anna");
    expect(
      screen.getByRole("button", { name: "Create account" }),
    ).toBeEnabled();
  });

  it("a double click sends one request", async () => {
    useSession(null);
    const bodies = registerHandler();
    renderApp("/register");
    const user = await fill("anna", "anna@example.com", "secret-pass");
    await user.dblClick(screen.getByRole("button", { name: "Create account" }));
    await screen.findByRole("heading", { name: "Feed" });
    expect(bodies).toHaveLength(1);
  });

  it("links to login", async () => {
    useSession(null);
    renderApp("/register");
    expect(await screen.findByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );
  });
});
