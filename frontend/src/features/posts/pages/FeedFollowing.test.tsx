import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { errorBody } from "@/test/error-body";
import { useSession as signIn } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makePage, makePost } from "@/test/post-fixtures";
import { renderApp } from "@/test/render";

/** Answer the feed by its `following` param; returns what was asked. */
function serveFeeds(all: unknown, following: unknown) {
  const asked: (string | null)[] = [];
  server.use(
    http.get("/api/v1/posts", ({ request }) => {
      const flag = new URL(request.url).searchParams.get("following");
      asked.push(flag);
      return HttpResponse.json((flag ? following : all) as never);
    }),
  );
  return asked;
}

const everyone = makePage([makePost({ id: 1, title: "Everyone's" })]);
const followed = makePage([makePost({ id: 2, title: "From a friend" })]);

describe("Following feed", () => {
  it("has two tabs, All current at first, and sends no flag", async () => {
    signIn();
    const asked = serveFeeds(everyone, followed);
    renderApp("/");
    await screen.findByText("Everyone's");
    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Following" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(asked).toEqual([null]);
  });

  it("opens by address and asks with following=1", async () => {
    signIn();
    const asked = serveFeeds(everyone, followed);
    renderApp("/?feed=following");
    await screen.findByText("From a friend");
    expect(screen.queryByText("Everyone's")).toBeNull();
    expect(asked).toEqual(["1"]);
    expect(screen.getByRole("link", { name: "Following" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("switches between the two feeds with the tabs", async () => {
    signIn();
    serveFeeds(everyone, followed);
    renderApp("/");
    const user = userEvent.setup();
    await screen.findByText("Everyone's");
    await user.click(screen.getByRole("link", { name: "Following" }));
    await screen.findByText("From a friend");
    await user.click(screen.getByRole("link", { name: "All" }));
    await screen.findByText("Everyone's");
  });

  it("tells to follow people when the feed is empty", async () => {
    signIn();
    serveFeeds(everyone, makePage([]));
    renderApp("/?feed=following");
    const main = within(await screen.findByRole("main"));
    expect(
      await main.findByText("No posts from people you follow yet"),
    ).toBeVisible();
    expect(
      main.getByText(
        "Follow members on their profiles to see their posts here.",
      ),
    ).toBeVisible();
    expect(screen.queryByText("No posts yet")).toBeNull();
  });

  it("treats an unknown tab as everyone's posts", async () => {
    signIn();
    const asked = serveFeeds(everyone, followed);
    renderApp("/?feed=nonsense");
    await screen.findByText("Everyone's");
    expect(asked).toEqual([null]);
  });

  it("shows an error with retry when the following feed fails", async () => {
    signIn();
    server.use(
      http.get("/api/v1/posts", () =>
        HttpResponse.json(errorBody("internal_error", "x"), { status: 500 }),
      ),
    );
    renderApp("/?feed=following");
    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeVisible();
  });
});
