import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { useSession } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makePage, makePost } from "@/test/post-fixtures";
import { renderApp } from "@/test/render";
import { errorBody } from "@/test/error-body";

const FEED = "/api/v1/posts";

/** Serve pages by cursor; returns the cursors the page asked for. */
function servePages(pages: Record<string, unknown>) {
  const asked: string[] = [];
  server.use(
    http.get(FEED, ({ request }) => {
      const cursor = new URL(request.url).searchParams.get("cursor") ?? "";
      asked.push(cursor);
      return HttpResponse.json(pages[cursor] as never);
    }),
  );
  return asked;
}

const first = makePage(
  [makePost({ id: 3, title: "Third" }), makePost({ id: 2, title: "Second" })],
  "c1",
);
const second = makePage([makePost({ id: 1, title: "First" })]);

// the header keeps an empty live region: look inside the page body only
const body = () => within(screen.getByRole("main"));

const titles = () =>
  screen
    .getAllByRole("article")
    .map((a) => within(a).getByRole("heading").textContent);

describe("FeedPage", () => {
  it("shows a skeleton, then the posts newest first", async () => {
    useSession();
    servePages({ "": first });
    renderApp("/");
    expect(await screen.findByRole("heading", { name: "Feed" })).toBeVisible();
    expect(screen.getByTestId("feed-skeleton")).toBeInTheDocument();
    await screen.findAllByRole("article");
    expect(titles()).toEqual(["Third", "Second"]);
    expect(screen.queryByTestId("feed-skeleton")).not.toBeInTheDocument();
  });

  it("appends the next page on Load more and then hides the button", async () => {
    useSession();
    const asked = servePages({ "": first, c1: second });
    renderApp("/");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Load more" }));
    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(3));
    expect(titles()).toEqual(["Third", "Second", "First"]);
    expect(asked).toEqual(["", "c1"]);
    expect(
      screen.queryByRole("button", { name: "Load more" }),
    ).not.toBeInTheDocument();
  });

  it("sends one request for a double click on Load more", async () => {
    useSession();
    const asked = servePages({ "": first, c1: second });
    renderApp("/");
    const user = userEvent.setup();
    const button = await screen.findByRole("button", { name: "Load more" });
    await user.dblClick(button);
    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(3));
    expect(asked.filter((c) => c === "c1")).toHaveLength(1);
  });

  it("keeps the posts when the next page fails and offers Try again", async () => {
    useSession();
    let fail = true;
    server.use(
      http.get(FEED, ({ request }) => {
        const cursor = new URL(request.url).searchParams.get("cursor");
        if (!cursor) return HttpResponse.json(first);
        if (fail) {
          return HttpResponse.json(errorBody("internal_error", "boom"), {
            status: 500,
          });
        }
        return HttpResponse.json(second);
      }),
    );
    renderApp("/");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Load more" }));
    expect(await body().findByRole("alert")).toHaveTextContent(
      "Could not load more posts",
    );
    expect(screen.getAllByRole("article")).toHaveLength(2);
    fail = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(3));
    expect(body().queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says so when there are no posts, with a link to write one", async () => {
    useSession();
    servePages({ "": makePage([]) });
    renderApp("/");
    expect(await screen.findByText("No posts yet")).toBeInTheDocument();
    expect(body().getByRole("link", { name: "New post" })).toHaveAttribute(
      "href",
      "/posts/new",
    );
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
  });

  it("shows an error with Try again when the first page fails", async () => {
    useSession();
    let fail = true;
    server.use(
      http.get(FEED, () =>
        fail
          ? HttpResponse.json(errorBody("internal_error", "boom"), {
              status: 500,
            })
          : HttpResponse.json(second),
      ),
    );
    renderApp("/");
    await waitFor(() => expect(body().getByRole("alert")).toBeVisible());
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    fail = false;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findAllByRole("article")).toHaveLength(1);
  });

  it("shows an error, not a blank page, when the server is unreachable", async () => {
    useSession();
    server.use(http.get(FEED, () => HttpResponse.error()));
    renderApp("/");
    await waitFor(() => expect(body().getByRole("alert")).toBeVisible());
  });
});
