import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { feedKey, postKey } from "@/shared/hooks/query-keys";
import { allowWrites, useSession as signIn } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makePage, makePost } from "@/test/post-fixtures";
import { createQueryWrapper } from "@/test/query-wrapper";
import { CommentSection } from "./CommentSection";
import { errorBody } from "@/test/error-body";

const COMMENTS = "/api/v1/posts/5/comments";
const ONE = "/api/v1/comments/1";

function stored(id: number, author: string, body: string) {
  return {
    id,
    post_id: 5,
    author: { id: 2, username: author },
    body,
    created_at: "2026-12-06T10:00:00Z",
    edited_at: null,
  };
}

function setup(count = 2) {
  signIn();
  allowWrites();
  server.use(
    http.get(COMMENTS, () =>
      HttpResponse.json({
        items: [stored(1, "anna", "Mine"), stored(2, "bo", "Theirs")],
        next_cursor: null,
      }),
    ),
  );
  const { queryClient, Wrapper } = createQueryWrapper();
  queryClient.setQueryData(
    postKey(5),
    makePost({ id: 5, comment_count: count }),
  );
  queryClient.setQueryData(feedKey, {
    pages: [makePage([makePost({ id: 5, comment_count: count })])],
    pageParams: [undefined],
  });
  render(
    <MemoryRouter>
      <Wrapper>
        <CommentSection postId={5} />
      </Wrapper>
    </MemoryRouter>,
  );
  return { queryClient, user: userEvent.setup() };
}

const askButton = () =>
  screen.findByRole("button", { name: "Delete comment by anna" });
const dialog = () => screen.getByRole("dialog");
const confirm = () => within(dialog()).getByRole("button", { name: "Delete" });

function serveDelete(status: number, body?: object) {
  server.use(
    http.delete(ONE, () =>
      body
        ? HttpResponse.json(body, { status })
        : new HttpResponse(null, { status }),
    ),
  );
}

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await askButton());
  await screen.findByRole("dialog");
}

describe("CommentSection: delete", () => {
  it("offers Delete on my own comments only", async () => {
    setup();
    await askButton();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(
      screen.getAllByRole("button", { name: /^Delete comment/ }),
    ).toHaveLength(1);
    expect(
      screen.queryByRole("button", { name: "Delete comment by bo" }),
    ).toBeNull();
  });

  it("deletes after confirming and counts it down", async () => {
    serveDelete(204);
    const { queryClient, user } = setup();
    await openDialog(user);
    await user.click(confirm());
    await waitFor(() => expect(screen.queryByText("Mine")).toBeNull());
    expect(screen.getByText("Theirs")).toBeVisible();
    expect(queryClient.getQueryData(postKey(5))).toMatchObject({
      comment_count: 1,
    });
    expect(queryClient.getQueryState(feedKey)?.isInvalidated).toBe(true);
  });

  it("cancel sends nothing and keeps the comment", async () => {
    let calls = 0;
    server.use(
      http.delete(ONE, () => {
        calls += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = setup();
    await openDialog(user);
    await user.click(within(dialog()).getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("Mine")).toBeVisible();
    expect(calls).toBe(0);
  });

  it("shows the 403 text in the dialog and keeps the comment", async () => {
    serveDelete(403, errorBody("forbidden", "no"));
    const { queryClient, user } = setup();
    await openDialog(user);
    await user.click(confirm());
    expect(
      await within(dialog()).findByText(
        "You can only delete your own comments.",
      ),
    ).toBeVisible();
    expect(screen.getByText("Mine")).toBeVisible();
    expect(queryClient.getQueryData(postKey(5))).toMatchObject({
      comment_count: 2,
    });
  });

  it("treats a 404 as already deleted", async () => {
    serveDelete(404, errorBody("not_found", "gone"));
    const { queryClient, user } = setup();
    await openDialog(user);
    await user.click(confirm());
    await waitFor(() => expect(screen.queryByText("Mine")).toBeNull());
    expect(queryClient.getQueryData(postKey(5))).toMatchObject({
      comment_count: 1,
    });
  });

  it("keeps the comment when the network fails", async () => {
    server.use(http.delete(ONE, () => HttpResponse.error()));
    const { user } = setup();
    await openDialog(user);
    await user.click(confirm());
    expect(
      await within(dialog()).findByText(
        "Could not delete the comment. Try again.",
      ),
    ).toBeVisible();
    expect(screen.getByText("Mine")).toBeVisible();
  });

  it("never lets the count go below zero", async () => {
    serveDelete(204);
    const { queryClient, user } = setup(0);
    await openDialog(user);
    await user.click(confirm());
    await waitFor(() => expect(screen.queryByText("Mine")).toBeNull());
    expect(queryClient.getQueryData(postKey(5))).toMatchObject({
      comment_count: 0,
    });
  });

  it("makes one request for a double click on Delete", async () => {
    let deletes = 0;
    server.use(
      http.delete(ONE, () => {
        deletes += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = setup();
    await openDialog(user);
    await user.dblClick(confirm());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(deletes).toBe(1);
  });
});
