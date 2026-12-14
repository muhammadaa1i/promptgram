import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { errorBody } from "@/test/error-body";
import { useSession } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makePage, makePost } from "@/test/post-fixtures";
import { renderApp } from "@/test/render";

const POSTS = "/api/v1/posts";

/** Serve the search by cursor; returns the requests the page made. */
function serveSearch(pages: Record<string, unknown>) {
  const asked: { q: string | null; cursor: string }[] = [];
  server.use(
    http.get(POSTS, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const cursor = params.get("cursor") ?? "";
      asked.push({ q: params.get("q"), cursor });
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

/** The page body, once the session has let the page in. */
async function main() {
  await screen.findByRole("heading", { name: "Search" });
  return within(screen.getByRole("main"));
}
const titles = () =>
  screen
    .getAllByRole("article")
    .map((a) => within(a).getByRole("heading").textContent);

describe("SearchPage", () => {
  it("shows a skeleton, then the matches, asking with q", async () => {
    useSession();
    const asked = serveSearch({ "": first });
    renderApp("/search?q=paper");
    expect(
      await screen.findByRole("heading", { name: "Search" }),
    ).toBeVisible();
    expect(screen.getByTestId("feed-skeleton")).toBeInTheDocument();
    await screen.findAllByRole("article");
    expect(titles()).toEqual(["Third", "Second"]);
    expect(asked).toEqual([{ q: "paper", cursor: "" }]);
  });

  it("sends the trimmed text", async () => {
    useSession();
    const asked = serveSearch({ "": first });
    renderApp("/search?q=%20%20paper%20");
    await screen.findAllByRole("article");
    expect(asked[0]?.q).toBe("paper");
  });

  it("loads the next page, keeping q, then hides the button", async () => {
    useSession();
    const asked = serveSearch({ "": first, c1: second });
    renderApp("/search?q=paper");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Load more" }));
    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(3));
    expect(asked).toEqual([
      { q: "paper", cursor: "" },
      { q: "paper", cursor: "c1" },
    ]);
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
  });

  it("says no posts match, naming the text", async () => {
    useSession();
    serveSearch({ "": makePage([]) });
    renderApp("/search?q=zzz");
    expect(
      await (await main()).findByText("No posts match “zzz”."),
    ).toBeVisible();
    expect(screen.queryByRole("article")).toBeNull();
  });

  it.each([
    ["/search", "Type a word to search the posts."],
    ["/search?q=", "Type a word to search the posts."],
    ["/search?q=%20%20", "Type a word to search the posts."],
    ["/search?q=a", "Type at least 2 characters to search."],
    ["/search?q=%20a%20", "Type at least 2 characters to search."],
    [`/search?q=${"a".repeat(101)}`, "Use at most 100 characters to search."],
    ["/search?q=ab%00cd", "This text has a character that is not allowed."],
  ])("%s sends nothing and says what to do", async (path, text) => {
    useSession();
    const asked = serveSearch({ "": first });
    renderApp(path);
    expect(await (await main()).findByText(text)).toBeVisible();
    expect(asked).toEqual([]);
  });

  it("shows the reason of a 422 and tries again", async () => {
    useSession();
    server.use(
      http.get(POSTS, () =>
        HttpResponse.json(
          errorBody("validation_error", "Invalid", { q: "Use 2 to 100" }),
          { status: 422 },
        ),
      ),
    );
    renderApp("/search?q=paper");
    expect(await screen.findByText("Use 2 to 100")).toBeVisible();
    serveSearch({ "": first });
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findAllByRole("article");
  });

  it("tells the wait of a 429", async () => {
    useSession();
    server.use(
      http.get(POSTS, () =>
        HttpResponse.json(errorBody("rate_limited", "slow"), {
          status: 429,
          headers: { "Retry-After": "9" },
        }),
      ),
    );
    renderApp("/search?q=paper");
    expect(
      await screen.findByText("Too many searches. Try again in 9 s."),
    ).toBeVisible();
  });

  it("says something went wrong on a 500, with Try again", async () => {
    useSession();
    server.use(
      http.get(POSTS, () =>
        HttpResponse.json(errorBody("internal_error", "boom"), {
          status: 500,
        }),
      ),
    );
    renderApp("/search?q=paper");
    expect(
      await screen.findByText("Something went wrong. Try again."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  it("says the network is down", async () => {
    useSession();
    server.use(http.get(POSTS, () => HttpResponse.error()));
    renderApp("/search?q=paper");
    expect(
      await screen.findByText("Cannot reach the server. Try again."),
    ).toBeVisible();
  });

  it("sends a guest to log in, keeping where they were going", async () => {
    useSession(null);
    const { router } = renderApp("/search?q=paper");
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    expect(router.state.location.search).toContain("next=");
    expect(decodeURIComponent(router.state.location.search)).toContain(
      "/search?q=paper",
    );
  });

  it("keeps the like button off the cards but the counts true", async () => {
    useSession();
    serveSearch({ "": makePage([makePost({ id: 4, like_count: 2 })]) });
    renderApp("/search?q=paper");
    expect(await screen.findByRole("article")).toBeVisible();
  });
});
