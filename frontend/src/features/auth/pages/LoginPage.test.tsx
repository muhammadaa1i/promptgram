import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { SESSION_ENDED_STATE } from "../lib/session-ended";
import { anna, useSession } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { renderApp } from "@/test/render";
import { errorBody } from "@/test/error-body";

const API = "/api/v1";

function loginHandler(respond: () => Response = () => HttpResponse.json(anna)) {
  const bodies: unknown[] = [];
  server.use(
    http.get(`${API}/auth/csrf`, () => HttpResponse.json({ csrf_token: "t0" })),
    http.post(`${API}/auth/login`, async ({ request }) => {
      bodies.push(await request.json());
      return respond();
    }),
  );
  return bodies;
}

const failure =
  (status: number, code: string, headers = {}) =>
  () =>
    HttpResponse.json(errorBody(code, "m"), { status, headers });

async function fillAndSubmit(login: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("Username or email"), login);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Log in" }));
  return user;
}

describe("LoginPage", () => {
  it("logs in and lands on the feed", async () => {
    useSession(null);
    const bodies = loginHandler();
    renderApp("/login");
    await fillAndSubmit("  Anna ", "secret-pass");
    expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe(
      "Feed",
    );
    expect(bodies).toEqual([{ identifier: "Anna", password: "secret-pass" }]);
  });

  it("goes back to the page the visitor wanted", async () => {
    useSession(null);
    loginHandler();
    renderApp("/login?next=%2Fposts%2F5");
    await fillAndSubmit("anna", "secret-pass");
    expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe(
      "Post 5",
    );
  });

  it("submits with Enter", async () => {
    useSession(null);
    const bodies = loginHandler();
    renderApp("/login");
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText("Username or email"), "anna");
    await user.type(screen.getByLabelText("Password"), "secret-pass{Enter}");
    await waitFor(() => expect(bodies).toHaveLength(1));
  });

  it("checks empty fields before sending anything", async () => {
    useSession(null);
    const bodies = loginHandler();
    renderApp("/login");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Log in" }));
    expect(screen.getByText("Enter your username or email")).toBeVisible();
    expect(screen.getByText("Enter your password")).toBeVisible();
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(
      "Enter your password",
    );
    expect(bodies).toHaveLength(0);
  });

  it("wrong login: one message, password cleared and focused", async () => {
    useSession(null);
    loginHandler(failure(401, "invalid_credentials"));
    renderApp("/login");
    await fillAndSubmit("anna", "wrong-pass");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Wrong username, email or password.",
    );
    expect(screen.getByLabelText("Username or email")).toHaveValue("anna");
    expect(screen.getByLabelText("Password")).toHaveValue("");
    expect(screen.getByLabelText("Password")).toHaveFocus();
  });

  it("429: shows the wait and disables the button", async () => {
    useSession(null);
    loginHandler(failure(429, "rate_limited", { "Retry-After": "30" }));
    renderApp("/login");
    await fillAndSubmit("anna", "secret-pass");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /Too many attempts. Try again in \d+ s./,
    );
    expect(screen.getByRole("button", { name: "Log in" })).toBeDisabled();
  });

  it("network failure: says so and keeps the form usable", async () => {
    useSession(null);
    loginHandler(() => HttpResponse.error());
    renderApp("/login");
    await fillAndSubmit("anna", "secret-pass");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Cannot reach the server. Try again.",
    );
    expect(screen.getByRole("button", { name: "Log in" })).toBeEnabled();
  });

  it("a double click sends one request", async () => {
    useSession(null);
    const bodies = loginHandler();
    renderApp("/login");
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText("Username or email"), "anna");
    await user.type(screen.getByLabelText("Password"), "secret-pass");
    await user.dblClick(screen.getByRole("button", { name: "Log in" }));
    await screen.findByRole("heading", { name: "Feed" });
    expect(bodies).toHaveLength(1);
  });

  it("has a link to register and no notice by default", async () => {
    useSession(null);
    renderApp("/login");
    expect(
      await screen.findByRole("link", { name: "Register" }),
    ).toHaveAttribute("href", "/register");
    expect(screen.queryByText(/session ended/)).not.toBeInTheDocument();
  });

  it("tells a member whose session ended", async () => {
    useSession(null);
    renderApp({ pathname: "/login", state: SESSION_ENDED_STATE });
    expect(
      await screen.findByText("Your session ended. Log in again."),
    ).toHaveAttribute("role", "status");
  });

  it("drops the session notice at the first submit, keeping the error", async () => {
    useSession(null);
    loginHandler(failure(401, "invalid_credentials"));
    renderApp({ pathname: "/login", state: SESSION_ENDED_STATE });
    await screen.findByText("Your session ended. Log in again.");
    await fillAndSubmit("anna", "wrong-pass");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Wrong username, email or password.",
    );
    expect(screen.queryByText(/session ended/)).not.toBeInTheDocument();
  });
});
