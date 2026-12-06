import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { anna, useSession } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { renderApp } from "@/test/render";

const API = "/api/v1";

function logoutHandler(respond: () => Response) {
  let calls = 0;
  server.use(
    http.get(`${API}/auth/csrf`, () => HttpResponse.json({ csrf_token: "t0" })),
    http.post(`${API}/auth/logout`, () => {
      calls += 1;
      return respond();
    }),
  );
  return () => calls;
}

const ok = () => new HttpResponse(null, { status: 204 });

describe("header", () => {
  it("shows the username from /auth/me, never the email", async () => {
    useSession();
    renderApp("/");
    expect(await screen.findByRole("link", { name: "anna" })).toHaveAttribute(
      "href",
      "/u/anna",
    );
    expect(screen.queryByText(anna.email)).toBeNull();
  });

  it("log out: goes to /login without next and forgets the cache", async () => {
    useSession();
    const calls = logoutHandler(ok);
    const { router, queryClient } = renderApp("/posts/5");
    queryClient.setQueryData(["feed"], { pages: [] });
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Log out" }));
    expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe(
      "Log in",
    );
    expect(calls()).toBe(1);
    expect(router.state.location.pathname).toBe("/login");
    expect(router.state.location.search).toBe("");
    expect(queryClient.getQueryData(["feed"])).toBeUndefined();
    expect(queryClient.getQueryData(["me"])).toBeNull();
  });

  it("after log out a member URL is a visitor URL again", async () => {
    useSession();
    logoutHandler(ok);
    const { router } = renderApp("/");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Log out" }));
    await screen.findByRole("heading", { name: "Log in" });
    await router.navigate("/posts/7");
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    const { search } = router.state.location;
    expect(new URLSearchParams(search).get("next")).toBe("/posts/7");
  });

  it("a failed log out keeps the session and says so", async () => {
    useSession();
    logoutHandler(() => HttpResponse.error());
    const { router, queryClient } = renderApp("/");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Log out" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not log out, try again",
    );
    expect(router.state.location.pathname).toBe("/");
    expect(queryClient.getQueryData(["me"])).toEqual(anna);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Log out" })).toBeEnabled(),
    );
  });

  it("a double click logs out once", async () => {
    useSession();
    const calls = logoutHandler(ok);
    renderApp("/");
    const user = userEvent.setup();
    await user.dblClick(await screen.findByRole("button", { name: "Log out" }));
    await screen.findByRole("heading", { name: "Log in" });
    expect(calls()).toBe(1);
  });
});
