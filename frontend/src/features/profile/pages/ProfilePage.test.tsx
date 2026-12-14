import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { useSession as signIn } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makePage, makePost } from "@/test/post-fixtures";
import { renderApp } from "@/test/render";
import { errorBody } from "@/test/error-body";

const USERS = "/api/v1/users";

function profile(
  over: {
    username?: string;
    post_count?: number;
    follower_count?: number;
    following_count?: number;
    followed_by_me?: boolean;
  } = {},
) {
  return {
    username: "anna",
    created_at: "2026-01-02T10:00:00Z",
    post_count: 3,
    follower_count: 0,
    following_count: 0,
    followed_by_me: false,
    ...over,
  };
}

/** Serve one member: the profile and its posts by cursor. Returns the
 *  cursors asked for. */
function serveMember(
  name: string,
  answer: unknown,
  pages: Record<string, unknown> = { "": makePage([]) },
) {
  const asked: string[] = [];
  server.use(
    http.get(`${USERS}/${name}`, () => HttpResponse.json(answer as never)),
    http.get(`${USERS}/${name}/posts`, ({ request }) => {
      const cursor = new URL(request.url).searchParams.get("cursor") ?? "";
      asked.push(cursor);
      return HttpResponse.json(pages[cursor] as never);
    }),
  );
  return asked;
}

const titles = () =>
  screen
    .getAllByRole("article")
    .map((a) => within(a).getByRole("heading").textContent);

const first = makePage(
  [makePost({ id: 3, title: "Third" }), makePost({ id: 2, title: "Second" })],
  "c1",
);
const second = makePage([makePost({ id: 1, title: "First" })]);

describe("ProfilePage", () => {
  it("shows a skeleton, then the name, the join date, the count and the posts", async () => {
    signIn();
    let open: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (open = resolve));
    serveMember("anna", profile(), { "": first, c1: second });
    server.use(
      http.get(`${USERS}/anna`, async () => {
        await gate;
        return HttpResponse.json(profile());
      }),
    );
    renderApp("/u/anna");
    expect(await screen.findByTestId("profile-skeleton")).toBeInTheDocument();
    open();
    expect(
      await screen.findByRole("heading", { level: 1, name: "anna" }),
    ).toBeVisible();
    expect(screen.getByText("Member since 2 Jan 2026")).toBeVisible();
    expect(screen.getByText("3 posts")).toBeVisible();
    await screen.findAllByRole("article");
    expect(titles()).toEqual(["Third", "Second"]);
    expect(screen.queryByTestId("profile-skeleton")).not.toBeInTheDocument();
  });

  it("shows the name as the API spells it, whatever the URL says", async () => {
    signIn();
    serveMember("ANNA", profile({ username: "Anna_Lee" }));
    renderApp("/u/ANNA");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Anna_Lee" }),
    ).toBeVisible();
  });

  it("says '1 post' for one", async () => {
    signIn();
    serveMember("anna", profile({ post_count: 1 }), {
      "": makePage([makePost({ id: 1 })]),
    });
    renderApp("/u/anna");
    expect(await screen.findByText("1 post")).toBeVisible();
  });

  it("says 'No posts yet' for a member with none", async () => {
    signIn();
    serveMember("anna", profile({ post_count: 0 }));
    renderApp("/u/anna");
    expect(await screen.findByText("0 posts")).toBeVisible();
    expect(await screen.findByText("No posts yet")).toBeVisible();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("appends the next page on Load more, then hides the button", async () => {
    signIn();
    const asked = serveMember("anna", profile(), { "": first, c1: second });
    renderApp("/u/anna");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Load more" }));
    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(3));
    expect(titles()).toEqual(["Third", "Second", "First"]);
    expect(asked).toEqual(["", "c1"]);
    expect(
      screen.queryByRole("button", { name: "Load more" }),
    ).not.toBeInTheDocument();
  });

  it("keeps the posts when the next page fails and offers Try again", async () => {
    signIn();
    let fail = true;
    server.use(
      http.get(`${USERS}/anna`, () => HttpResponse.json(profile())),
      http.get(`${USERS}/anna/posts`, ({ request }) => {
        const cursor = new URL(request.url).searchParams.get("cursor");
        if (cursor === "c1" && fail) {
          return HttpResponse.json(errorBody("internal_error", "boom"), {
            status: 500,
          });
        }
        return HttpResponse.json((cursor ? second : first) as never);
      }),
    );
    renderApp("/u/anna");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Load more" }));
    const retry = await screen.findByRole("button", { name: "Try again" });
    expect(titles()).toEqual(["Third", "Second"]);
    fail = false;
    await user.click(retry);
    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(3));
  });

  it("shows the not found view for an unknown member and loads no posts", async () => {
    signIn();
    let postsAsked = 0;
    server.use(
      http.get(`${USERS}/ghost`, () =>
        HttpResponse.json(errorBody("not_found", "no such user"), {
          status: 404,
        }),
      ),
      http.get(`${USERS}/ghost/posts`, () => {
        postsAsked += 1;
        return HttpResponse.json(errorBody("not_found", "x"), {
          status: 404,
        });
      }),
    );
    renderApp("/u/ghost");
    expect(
      await screen.findByText("This user does not exist or was removed"),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Back to the feed" }),
    ).toBeVisible();
    expect(postsAsked).toBe(0);
  });

  it("shows an error with Try again when the profile cannot load", async () => {
    signIn();
    let fail = true;
    server.use(
      http.get(`${USERS}/anna`, () =>
        fail
          ? HttpResponse.json(errorBody("internal_error", "boom"), {
              status: 500,
            })
          : HttpResponse.json(profile()),
      ),
    );
    renderApp("/u/anna");
    const retry = await screen.findByRole("button", { name: "Try again" });
    fail = false;
    await userEvent.setup().click(retry);
    expect(
      await screen.findByRole("heading", { level: 1, name: "anna" }),
    ).toBeVisible();
  });

  it("keeps the header and offers Try again when only the posts fail", async () => {
    signIn();
    let fail = true;
    server.use(
      http.get(`${USERS}/anna`, () => HttpResponse.json(profile())),
      http.get(`${USERS}/anna/posts`, () =>
        fail
          ? HttpResponse.json(errorBody("internal_error", "boom"), {
              status: 500,
            })
          : HttpResponse.json(first as never),
      ),
    );
    renderApp("/u/anna");
    const retry = await screen.findByRole("button", { name: "Try again" });
    expect(
      screen.getByRole("heading", { level: 1, name: "anna" }),
    ).toBeVisible();
    fail = false;
    await userEvent.setup().click(retry);
    await screen.findAllByRole("article");
    expect(titles()).toEqual(["Third", "Second"]);
  });

  it("opens the profile from the author link of a post card", async () => {
    signIn();
    server.use(
      http.get("/api/v1/posts", () =>
        HttpResponse.json(
          makePage([makePost({ author: { id: 2, username: "bob" } })]) as never,
        ),
      ),
      http.get(`${USERS}/bob`, () =>
        HttpResponse.json(profile({ username: "bob" })),
      ),
    );
    const { router } = renderApp("/");
    await userEvent
      .setup()
      .click(await screen.findByRole("link", { name: "bob" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/u/bob"));
    expect(
      await screen.findByRole("heading", { level: 1, name: "bob" }),
    ).toBeVisible();
  });
});
