import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { allowWrites, useSession as signIn } from "@/test/handlers";
import { errorBody } from "@/test/error-body";
import { server } from "@/test/msw-server";
import { renderApp } from "@/test/render";

const BOB = "/api/v1/users/bob";
const FOLLOW = `${BOB}/follow`;

function bob(over: Record<string, unknown> = {}) {
  return {
    username: "bob",
    created_at: "2026-01-02T10:00:00Z",
    post_count: 0,
    follower_count: 2,
    following_count: 5,
    followed_by_me: false,
    ...over,
  };
}

function serveBob(over: Record<string, unknown> = {}) {
  server.use(http.get(BOB, () => HttpResponse.json(bob(over))));
}

function answer(following: boolean, follower_count: number, ms = 0) {
  return async () => {
    await delay(ms);
    return HttpResponse.json({ following, follower_count });
  };
}

function failWith(status: number, code: string, headers = {}) {
  return () => HttpResponse.json(errorBody(code, "x"), { status, headers });
}

async function openBob(over: Record<string, unknown> = {}) {
  signIn();
  allowWrites();
  serveBob(over);
  renderApp("/u/bob");
  await screen.findByRole("heading", { name: "bob" });
  return userEvent.setup();
}

describe("profile follow counts", () => {
  it("shows the followers and following counts", async () => {
    await openBob();
    expect(screen.getByText("2 followers · 5 following")).toBeVisible();
  });

  it("says 1 follower in the singular", async () => {
    await openBob({ follower_count: 1 });
    expect(screen.getByText("1 follower · 5 following")).toBeVisible();
  });
});

describe("Follow button", () => {
  it("is not on my own profile", async () => {
    signIn();
    server.use(
      http.get("/api/v1/users/anna", () =>
        HttpResponse.json(bob({ username: "anna" })),
      ),
    );
    renderApp("/u/anna");
    await screen.findByRole("heading", { name: "anna" });
    expect(screen.queryByRole("button", { name: /follow/i })).toBeNull();
  });

  it("is not on my own profile typed in other case", async () => {
    signIn();
    server.use(
      http.get("/api/v1/users/ANNA", () =>
        HttpResponse.json(bob({ username: "anna" })),
      ),
    );
    renderApp("/u/ANNA");
    await screen.findByRole("heading", { name: "anna" });
    expect(screen.queryByRole("button", { name: /follow/i })).toBeNull();
  });

  it("follows at once and takes the count of the server", async () => {
    const user = await openBob();
    server.use(http.put(FOLLOW, answer(true, 9, 100)));

    await user.click(screen.getByRole("button", { name: "Follow" }));

    const button = await screen.findByRole("button", { name: "Following" });
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("3 followers · 5 following")).toBeVisible();
    await waitFor(() =>
      expect(screen.getByText("9 followers · 5 following")).toBeVisible(),
    );
  });

  it("unfollows", async () => {
    const user = await openBob({ followed_by_me: true });
    server.use(http.delete(FOLLOW, answer(false, 1)));

    await user.click(screen.getByRole("button", { name: "Following" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Follow" })).toHaveAttribute(
        "aria-pressed",
        "false",
      ),
    );
    expect(screen.getByText("1 follower · 5 following")).toBeVisible();
  });

  it("sends one request for a double click", async () => {
    const user = await openBob();
    let calls = 0;
    server.use(
      http.put(FOLLOW, async () => {
        calls += 1;
        await delay(100);
        return HttpResponse.json({ following: true, follower_count: 3 });
      }),
    );
    const button = screen.getByRole("button", { name: "Follow" });
    await user.dblClick(button);
    await screen.findByRole("button", { name: "Following" });
    expect(calls).toBe(1);
  });

  it.each([
    [404, "not_found", "This member no longer exists"],
    [422, "validation_error", "You cannot follow yourself"],
    [500, "internal_error", "Could not save your change"],
  ])("puts it back on a %s and says why", async (status, code, text) => {
    const user = await openBob();
    server.use(http.put(FOLLOW, failWith(status, code)));

    await user.click(screen.getByRole("button", { name: "Follow" }));

    expect(await screen.findByText(text)).toBeVisible();
    expect(screen.getByRole("button", { name: "Follow" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByText("2 followers · 5 following")).toBeVisible();
  });

  it("puts an unfollow back on a 500 and says it neutrally", async () => {
    const user = await openBob({ followed_by_me: true });
    server.use(http.delete(FOLLOW, failWith(500, "internal_error")));
    await user.click(screen.getByRole("button", { name: "Following" }));
    expect(await screen.findByText("Could not save your change")).toBeVisible();
    expect(screen.getByRole("button", { name: "Following" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("tells the wait of a 429", async () => {
    const user = await openBob();
    server.use(
      http.put(FOLLOW, failWith(429, "rate_limited", { "Retry-After": "6" })),
    );
    await user.click(screen.getByRole("button", { name: "Follow" }));
    expect(
      await screen.findByText("Too many follows. Try again in 6 s."),
    ).toBeVisible();
  });

  it("puts it back when the network fails", async () => {
    const user = await openBob({ followed_by_me: true });
    server.use(http.delete(FOLLOW, () => HttpResponse.error()));
    await user.click(screen.getByRole("button", { name: "Following" }));
    expect(await screen.findByText("Could not save your change")).toBeVisible();
    expect(screen.getByRole("button", { name: "Following" })).toBeVisible();
  });

  it("clears the message on the next try", async () => {
    const user = await openBob();
    server.use(http.put(FOLLOW, failWith(500, "internal_error")));
    await user.click(screen.getByRole("button", { name: "Follow" }));
    await screen.findByText("Could not save your change");
    server.use(http.put(FOLLOW, answer(true, 3)));
    await user.click(screen.getByRole("button", { name: "Follow" }));
    await screen.findByRole("button", { name: "Following" });
    expect(screen.queryByText("Could not save your change")).toBeNull();
  });
});
