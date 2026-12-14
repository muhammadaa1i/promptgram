import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { allowWrites, useSession } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makePost } from "@/test/post-fixtures";
import { renderApp } from "@/test/render";
import type { Post } from "../api/post-schemas";

const POST = "/api/v1/posts/1";

function servePost(post: Post) {
  server.use(http.get(POST, () => HttpResponse.json(post)));
}

function serveError(status: number, code: string) {
  server.use(
    http.get(POST, () => HttpResponse.json({ code, message: "x" }, { status })),
  );
}

/** DELETE answers, and a log of every GET of the post made afterwards. */
function serveDelete(status: number, code = "internal_error") {
  const log = { deletes: 0, getsAfterDelete: 0 };
  server.use(
    http.get(POST, () => {
      if (log.deletes > 0) log.getsAfterDelete += 1;
      return HttpResponse.json(
        makePost({ author: { id: 1, username: "anna" } }),
      );
    }),
    http.delete(POST, () => {
      log.deletes += 1;
      return status === 204
        ? new HttpResponse(null, { status })
        : HttpResponse.json({ code, message: "x" }, { status });
    }),
  );
  return log;
}

// the header keeps an empty live region: look inside the page body only
const body = () => within(screen.getByRole("main"));
const loaded = () => screen.findByRole("heading", { level: 1 });

describe("PostPage", () => {
  it("shows a skeleton, then the whole post", async () => {
    useSession();
    servePost(
      makePost({
        title: "Summarise a paper",
        description: "Works best with short papers.",
        like_count: 3,
        comment_count: 1,
      }),
    );
    renderApp("/posts/1");
    expect(await screen.findByTestId("post-skeleton")).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Summarise a paper",
      }),
    ).toBeVisible();
    expect(screen.queryByTestId("post-skeleton")).not.toBeInTheDocument();
    expect(body().getByRole("link", { name: "anna" })).toHaveAttribute(
      "href",
      "/u/anna",
    );
    expect(body().getByText("gpt-4o")).toBeVisible();
    expect(body().getByText("6 Dec 2026")).toBeVisible();
    expect(body().getByText("Works best with short papers.")).toBeVisible();
    expect(body().getByText("3 likes")).toBeVisible();
    expect(body().getByText("1 comment")).toBeVisible();
  });

  it("keeps the prompt's line breaks and spaces, and never reads it as HTML", async () => {
    useSession();
    const prompt = "Line one\n\n  <b>indented</b>\n<img src=x onerror=boom()>";
    servePost(makePost({ prompt }));
    renderApp("/posts/1");
    const shown = await screen.findByText(/Line one/);
    expect(shown.textContent).toBe(prompt);
    expect(shown.querySelector("b, img")).toBeNull();
  });

  it("marks an edited post and leaves empty description out", async () => {
    useSession();
    servePost(
      makePost({
        edited: true,
        updated_at: "2026-12-07T10:00:00Z",
        description: "  ",
      }),
    );
    renderApp("/posts/1");
    await loaded();
    expect(body().getByText("(edited)")).toBeVisible();
    expect(body().queryByText("Description")).not.toBeInTheDocument();
  });

  it("says the post does not exist on a 404, and keeps the URL", async () => {
    useSession();
    serveError(404, "not_found");
    const { router } = renderApp("/posts/1");
    await screen.findByText("This post does not exist or was removed");
    expect(body().getByRole("link", { name: /feed/i })).toHaveAttribute(
      "href",
      "/",
    );
    expect(router.state.location.pathname).toBe("/posts/1");
  });

  it("lets a member like the post and shows the new count", async () => {
    useSession();
    allowWrites();
    servePost(makePost({ like_count: 3 }));
    server.use(
      http.put(`${POST}/like`, () =>
        HttpResponse.json({ liked: true, like_count: 4 }),
      ),
    );
    renderApp("/posts/1");
    const user = userEvent.setup();
    await loaded();
    await user.click(await body().findByRole("button", { name: "Like" }));
    expect(await body().findByText("4 likes")).toBeVisible();
    expect(body().getByRole("button", { name: "Liked" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("lets a member save another member's post", async () => {
    useSession();
    allowWrites();
    servePost(makePost({ author: { id: 2, username: "bo" } }));
    server.use(
      http.put(`${POST}/bookmark`, () =>
        HttpResponse.json({ bookmarked: true }),
      ),
    );
    renderApp("/posts/1");
    const user = userEvent.setup();
    await loaded();
    await user.click(await body().findByRole("button", { name: "Save" }));
    expect(
      await body().findByRole("button", { name: "Saved" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("offers no Save button on my own post", async () => {
    useSession();
    servePost(makePost({ author: { id: 1, username: "anna" } }));
    renderApp("/posts/1");
    await loaded();
    await body().findByRole("button", { name: "Like" });
    expect(body().queryByRole("button", { name: "Save" })).toBeNull();
  });

  it("lists the comments of the post under it", async () => {
    useSession();
    servePost(makePost({ comment_count: 1 }));
    server.use(
      http.get(`${POST}/comments`, () =>
        HttpResponse.json({
          items: [
            {
              id: 1,
              post_id: 1,
              author: { id: 2, username: "bo" },
              body: "Works well",
              created_at: "2026-12-06T10:00:00Z",
              edited_at: null,
            },
          ],
          next_cursor: null,
        }),
      ),
    );
    renderApp("/posts/1");
    await loaded();
    expect(await body().findByText("Works well")).toBeVisible();
    expect(body().getByRole("heading", { name: "Comments" })).toBeVisible();
  });

  it("shows an error with Try again on a 500 and recovers", async () => {
    useSession();
    serveError(500, "internal_error");
    renderApp("/posts/1");
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Try again" }));
    servePost(makePost());
    await user.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await loaded()).toBeVisible();
  });

  it("sends a bad id to the 404 page without calling the API", async () => {
    useSession();
    renderApp("/posts/abc");
    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });

  describe("who may edit and delete", () => {
    it("shows Edit and Delete to the author", async () => {
      useSession();
      servePost(makePost());
      renderApp("/posts/1");
      await loaded();
      expect(body().getByRole("link", { name: "Edit" })).toHaveAttribute(
        "href",
        "/posts/1/edit",
      );
      expect(body().getByRole("button", { name: "Delete post" })).toBeVisible();
    });

    it("compares names without caring about case", async () => {
      useSession();
      servePost(makePost({ author: { id: 1, username: "ANNA" } }));
      renderApp("/posts/1");
      await loaded();
      expect(body().getByRole("link", { name: "Edit" })).toBeVisible();
    });

    it("shows neither to another member", async () => {
      useSession();
      servePost(makePost({ author: { id: 2, username: "boris" } }));
      renderApp("/posts/1");
      await screen.findByRole("heading", { level: 1 });
      expect(body().queryByRole("link", { name: "Edit" })).toBeNull();
      expect(body().queryByRole("button", { name: "Delete post" })).toBeNull();
      expect(body().getByRole("button", { name: "Copy prompt" })).toBeVisible();
    });
  });

  describe("deleting", () => {
    async function openDialog() {
      const user = userEvent.setup();
      await loaded();
      await user.click(body().getByRole("button", { name: "Delete post" }));
      return { user, dialog: await screen.findByRole("dialog") };
    }

    it("asks first, and Cancel sends nothing", async () => {
      useSession();
      const log = serveDelete(204);
      renderApp("/posts/1");
      const { user, dialog } = await openDialog();
      await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(log.deletes).toBe(0);
    });

    it("deletes, goes to the feed and never shows the 404 view", async () => {
      useSession();
      allowWrites();
      const log = serveDelete(204);
      const { router } = renderApp("/posts/1");
      const { user, dialog } = await openDialog();
      await user.click(within(dialog).getByRole("button", { name: "Delete" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Feed" }),
      ).toBeVisible();
      expect(router.state.location.pathname).toBe("/");
      expect(log.deletes).toBe(1);
      expect(log.getsAfterDelete).toBe(0);
      expect(screen.queryByText(/does not exist/)).not.toBeInTheDocument();
    });

    it("uses replace, so Back does not land on the deleted post", async () => {
      useSession();
      allowWrites();
      serveDelete(204);
      const { router } = renderApp("/posts/1");
      const { user, dialog } = await openDialog();
      await user.click(within(dialog).getByRole("button", { name: "Delete" }));
      await screen.findByRole("heading", { level: 1, name: "Feed" });
      expect(router.state.historyAction).toBe("REPLACE");
    });

    it("sends one request on a double click", async () => {
      useSession();
      allowWrites();
      const log = serveDelete(204);
      renderApp("/posts/1");
      const { user, dialog } = await openDialog();
      const confirm = within(dialog).getByRole("button", { name: "Delete" });
      await user.dblClick(confirm);
      await screen.findByRole("heading", { level: 1, name: "Feed" });
      expect(log.deletes).toBe(1);
    });

    it("goes to the feed when the post is already gone (404)", async () => {
      useSession();
      allowWrites();
      serveDelete(404, "not_found");
      renderApp("/posts/1");
      const { user, dialog } = await openDialog();
      await user.click(within(dialog).getByRole("button", { name: "Delete" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Feed" }),
      ).toBeVisible();
    });

    it("explains a 403 in the dialog and keeps the post", async () => {
      useSession();
      allowWrites();
      serveDelete(403, "forbidden");
      renderApp("/posts/1");
      const { user, dialog } = await openDialog();
      await user.click(within(dialog).getByRole("button", { name: "Delete" }));
      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "You can only delete your own posts.",
      );
      expect(
        within(dialog).getByRole("button", { name: "Delete" }),
      ).toBeEnabled();
      expect(screen.getByRole("heading", { level: 1 })).toBeVisible();
    });

    it("shows a retry message on a 500 and works on the next try", async () => {
      useSession();
      allowWrites();
      serveDelete(500);
      renderApp("/posts/1");
      const { user, dialog } = await openDialog();
      await user.click(within(dialog).getByRole("button", { name: "Delete" }));
      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "Could not delete the post. Try again.",
      );
      serveDelete(204);
      await user.click(within(dialog).getByRole("button", { name: "Delete" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Feed" }),
      ).toBeVisible();
    });

    it("forgets an old error when the dialog is opened again", async () => {
      useSession();
      allowWrites();
      serveDelete(500);
      renderApp("/posts/1");
      const { user, dialog } = await openDialog();
      await user.click(within(dialog).getByRole("button", { name: "Delete" }));
      await within(dialog).findByRole("alert");
      await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
      await user.click(body().getByRole("button", { name: "Delete post" }));
      await waitFor(() =>
        expect(
          within(screen.getByRole("dialog")).getByRole("alert"),
        ).toBeEmptyDOMElement(),
      );
    });
  });
});
