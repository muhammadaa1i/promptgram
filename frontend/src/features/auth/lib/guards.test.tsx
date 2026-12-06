import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { request } from "@/shared/api/client";
import { isSessionEnded } from "./session-ended";
import { z } from "zod";
import { renderApp } from "@/test/render";
import { useSession } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { errorBody } from "@/test/error-body";

const heading = () => screen.findByRole("heading", { level: 1 });

describe("RequireMember", () => {
  it("shows a spinner first, then the page for a member", async () => {
    useSession();
    renderApp("/");
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect((await heading()).textContent).toBe("Feed");
  });

  it("sends a visitor to /login with the page to come back to", async () => {
    useSession(null);
    const { router } = renderApp("/posts/5?tab=1");
    expect((await heading()).textContent).toBe("Log in");
    const { pathname, search } = router.state.location;
    expect(pathname).toBe("/login");
    expect(new URLSearchParams(search).get("next")).toBe("/posts/5?tab=1");
  });

  it("leaves the feed out of next", async () => {
    useSession(null);
    const { router } = renderApp("/");
    await heading();
    expect(router.state.location.search).toBe("");
  });

  it("shows an error, not a redirect, when /auth/me fails", async () => {
    server.use(http.get("/api/v1/auth/me", () => HttpResponse.error()));
    const { router } = renderApp("/");
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/");
  });

  it("Try again loads the page once the API is back", async () => {
    server.use(http.get("/api/v1/auth/me", () => HttpResponse.error()));
    renderApp("/");
    await screen.findByRole("alert");
    useSession();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect((await heading()).textContent).toBe("Feed");
  });

  it("shows the header with the member's own profile link", async () => {
    useSession();
    renderApp("/");
    await heading();
    expect(screen.getByRole("link", { name: "PromptGram" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("link", { name: "New post" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "anna" })).toHaveAttribute(
      "href",
      "/u/anna",
    );
    expect(screen.queryByText(/anna@example/)).not.toBeInTheDocument();
  });
});

describe("VisitorsOnly", () => {
  it("shows /login and /register to a visitor", async () => {
    useSession(null);
    renderApp("/register");
    expect((await heading()).textContent).toBe("Register");
  });

  it("sends a member from /login to the feed", async () => {
    useSession();
    const { router } = renderApp("/login");
    expect((await heading()).textContent).toBe("Feed");
    expect(router.state.location.pathname).toBe("/");
  });

  it("follows a safe next", async () => {
    useSession();
    renderApp("/login?next=%2Fposts%2F5");
    expect((await heading()).textContent).toBe("Post 5");
  });

  it.each(["//evil.com", "https://evil.com", "/login"])(
    "ignores next=%s",
    async (next) => {
      useSession();
      const { router } = renderApp(`/login?next=${encodeURIComponent(next)}`);
      expect((await heading()).textContent).toBe("Feed");
      expect(router.state.location.pathname).toBe("/");
    },
  );

  it("sends a member from /register to the feed, next ignored", async () => {
    useSession();
    renderApp("/register?next=%2Fposts%2F5");
    expect((await heading()).textContent).toBe("Feed");
  });
});

describe("not found", () => {
  it("is open to visitors and has no header", async () => {
    useSession(null);
    const { router } = renderApp("/nope");
    expect((await heading()).textContent).toBe("Page not found");
    expect(router.state.location.pathname).toBe("/nope");
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });
});

describe("lost session", () => {
  const schema = z.unknown();

  function expireSession() {
    server.use(
      http.get("/api/v1/posts", () =>
        HttpResponse.json(errorBody("unauthorized", "Log in first"), {
          status: 401,
        }),
      ),
    );
  }

  it("a 401 from any call sends the member to /login?next=", async () => {
    useSession();
    const { router, queryClient } = renderApp("/posts/5");
    await heading();
    expireSession();
    await request("GET", "/posts", schema).catch(() => undefined);
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/login");
    });
    const { search, state } = router.state.location;
    expect(new URLSearchParams(search).get("next")).toBe("/posts/5");
    expect(isSessionEnded(state)).toBe(true);
    expect(queryClient.getQueryData(["me"])).toBeNull();
  });

  it("does not loop when already on /login", async () => {
    useSession(null);
    const { router } = renderApp("/login");
    await heading();
    expireSession();
    await request("GET", "/posts", schema).catch(() => undefined);
    expect(router.state.location.pathname).toBe("/login");
    expect(router.state.location.search).toBe("");
  });
});
