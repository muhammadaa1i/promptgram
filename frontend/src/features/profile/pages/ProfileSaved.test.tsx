import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { errorBody } from "@/test/error-body";
import { useSession } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makePage, makePost } from "@/test/post-fixtures";
import { renderApp } from "@/test/render";

const API = "/api/v1";

function serveMember(name: string) {
  server.use(
    http.get(`${API}/users/${name}`, () =>
      HttpResponse.json({
        username: name,
        created_at: "2026-01-02T10:00:00Z",
        post_count: 0,
      }),
    ),
    http.get(`${API}/users/${name}/posts`, () =>
      HttpResponse.json(makePage([makePost({ title: "Mine" })])),
    ),
  );
}

const titles = () =>
  screen
    .getAllByRole("article")
    .map((a) => within(a).getByRole("heading").textContent);

describe("Saved tab", () => {
  it("is shown on my own profile only", async () => {
    useSession();
    serveMember("anna");
    renderApp("/u/anna");
    expect(await screen.findByRole("tab", { name: "Saved" })).toBeVisible();
  });

  it("is hidden on another member's profile", async () => {
    useSession();
    serveMember("bob");
    renderApp("/u/bob");
    await screen.findByText("Mine");
    expect(screen.queryByRole("tab")).toBeNull();
  });

  it("does not ask for the saved list until it is opened", async () => {
    useSession();
    serveMember("anna");
    let asked = 0;
    server.use(
      http.get(`${API}/me/bookmarks`, () => {
        asked += 1;
        return HttpResponse.json(makePage([]));
      }),
    );
    renderApp("/u/anna");
    await screen.findByText("Mine");
    expect(asked).toBe(0);
  });

  it("lists the saved posts and appends the next page", async () => {
    useSession();
    serveMember("anna");
    const cursors: (string | null)[] = [];
    server.use(
      http.get(`${API}/me/bookmarks`, ({ request }) => {
        const cursor = new URL(request.url).searchParams.get("cursor");
        cursors.push(cursor);
        return HttpResponse.json(
          cursor
            ? makePage([makePost({ id: 1, title: "Older" })])
            : makePage([makePost({ id: 2, title: "Newer" })], "c1"),
        );
      }),
    );
    renderApp("/u/anna");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("tab", { name: "Saved" }));
    await screen.findByText("Newer");
    expect(screen.queryByText("Mine")).toBeNull();
    await user.click(screen.getByRole("button", { name: /load more/i }));
    await screen.findByText("Older");
    expect(titles()).toEqual(["Newer", "Older"]);
    expect(cursors).toEqual([null, "c1"]);
  });

  it("says nothing is saved yet when the list is empty", async () => {
    useSession();
    serveMember("anna");
    server.use(
      http.get(`${API}/me/bookmarks`, () => HttpResponse.json(makePage([]))),
    );
    renderApp("/u/anna");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("tab", { name: "Saved" }));
    expect(await screen.findByText("Nothing saved yet")).toBeVisible();
  });

  it("offers Try again when the list fails, then shows it", async () => {
    useSession();
    serveMember("anna");
    let fail = true;
    server.use(
      http.get(`${API}/me/bookmarks`, () =>
        fail
          ? HttpResponse.json(errorBody("internal_error", "x"), {
              status: 500,
            })
          : HttpResponse.json(makePage([makePost({ title: "Kept" })])),
      ),
    );
    renderApp("/u/anna");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("tab", { name: "Saved" }));
    const retry = await screen.findByRole("button", { name: /try again/i });
    fail = false;
    await user.click(retry);
    expect(await screen.findByText("Kept")).toBeVisible();
  });

  it("goes back to Posts on the Posts tab", async () => {
    useSession();
    serveMember("anna");
    server.use(
      http.get(`${API}/me/bookmarks`, () => HttpResponse.json(makePage([]))),
    );
    renderApp("/u/anna");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("tab", { name: "Saved" }));
    await screen.findByText("Nothing saved yet");
    await user.click(screen.getByRole("tab", { name: "Posts" }));
    expect(await screen.findByText("Mine")).toBeVisible();
  });
});
