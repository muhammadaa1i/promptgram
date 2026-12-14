import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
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

function stored(id: number, body: string) {
  return {
    id,
    post_id: 5,
    author: { id: 1, username: "anna" },
    body,
    created_at: "2026-12-06T10:00:00Z",
    edited_at: null,
  };
}

function serveList(next_cursor: string | null = null) {
  server.use(
    http.get(COMMENTS, () =>
      HttpResponse.json({ items: [stored(1, "Earlier")], next_cursor }),
    ),
  );
}

function setup(next_cursor: string | null = null) {
  signIn();
  allowWrites();
  serveList(next_cursor);
  const { queryClient, Wrapper } = createQueryWrapper();
  queryClient.setQueryData(postKey(5), makePost({ id: 5, comment_count: 1 }));
  queryClient.setQueryData(feedKey, {
    pages: [makePage([makePost({ id: 5, comment_count: 1 })])],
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

const box = () => screen.findByRole("textbox", { name: "Add a comment" });
const send = () => screen.getByRole("button", { name: "Add comment" });

function serveAdd(onBody?: (body: unknown) => void) {
  server.use(
    http.post(COMMENTS, async ({ request }) => {
      const sent: unknown = await request.json();
      onBody?.(sent);
      return HttpResponse.json(stored(2, "Fresh"), { status: 201 });
    }),
  );
}

function serveAddFailure(status: number, body: object, headers = {}) {
  server.use(
    http.post(COMMENTS, () => HttpResponse.json(body, { status, headers })),
  );
}

describe("CommentSection: add", () => {
  it("adds, empties the box, shows it and counts it", async () => {
    let seen: unknown = null;
    serveAdd((sent) => (seen = sent));
    const { queryClient, user } = setup();
    await user.type(await box(), "Fresh");
    await user.click(send());

    expect(await screen.findByText("Fresh")).toBeVisible();
    expect(seen).toEqual({ body: "Fresh" });
    expect(await box()).toHaveValue("");
    expect(queryClient.getQueryData(postKey(5))).toMatchObject({
      comment_count: 2,
    });
    expect(queryClient.getQueryState(feedKey)?.isInvalidated).toBe(true);
  });

  it("says to load more when the new comment is on a later page", async () => {
    serveAdd();
    const { user } = setup("c2");
    await user.type(await box(), "Fresh");
    await user.click(send());

    expect(
      await screen.findByText("Comment added. Load more to see it."),
    ).toBeVisible();
    expect(screen.queryByText("Fresh")).not.toBeInTheDocument();
    expect(await box()).toHaveValue("");
  });

  it("never sends a blank comment", async () => {
    let calls = 0;
    server.use(
      http.post(COMMENTS, () => {
        calls += 1;
        return HttpResponse.json(stored(2, "x"), { status: 201 });
      }),
    );
    const { user } = setup();
    await user.type(await box(), "   ");
    await user.click(send());
    expect(await screen.findByText("Enter a comment")).toBeVisible();
    expect(calls).toBe(0);
  });

  it("never sends 1001 characters or a NUL", async () => {
    let calls = 0;
    server.use(
      http.post(COMMENTS, () => {
        calls += 1;
        return HttpResponse.json(stored(2, "x"), { status: 201 });
      }),
    );
    const { user } = setup();
    const field = await box();
    fireEvent.change(field, { target: { value: "a".repeat(1001) } });
    await user.click(send());
    expect(await screen.findByText("Use 1 to 1000 characters")).toBeVisible();
    fireEvent.change(field, { target: { value: "a\u0000b" } });
    await user.click(send());
    expect(
      await screen.findByText("This text has a character that is not allowed"),
    ).toBeVisible();
    expect(calls).toBe(0);
  });

  it("shows a 422 under the box and keeps the text", async () => {
    serveAddFailure(
      422,
      errorBody("validation_error", "Comment is too long", {
        body: "Comment is too long",
      }),
    );
    const { user } = setup();
    await user.type(await box(), "Typed");
    await user.click(send());
    expect(await screen.findByText("Comment is too long")).toBeVisible();
    expect(await box()).toHaveValue("Typed");
  });

  it("waits after a 429 and then lets the member send again", async () => {
    serveAddFailure(429, errorBody("rate_limited", "slow down"), {
      "Retry-After": "1",
    });
    const { user } = setup();
    await user.type(await box(), "Typed");
    await user.click(send());

    const waiting = await screen.findByRole("button", { name: /^Wait \d+ s$/ });
    expect(waiting).toBeDisabled();
    expect(await box()).toHaveValue("Typed");
    await waitFor(() => expect(send()).toBeEnabled(), { timeout: 3000 });
  });

  it("keeps the text and says so when the server cannot be reached", async () => {
    server.use(http.post(COMMENTS, () => HttpResponse.error()));
    const { user } = setup();
    await user.type(await box(), "Typed");
    await user.click(send());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Cannot reach the server",
    );
    expect(await box()).toHaveValue("Typed");
  });

  it("makes one request for a double submit", async () => {
    let calls = 0;
    server.use(
      http.post(COMMENTS, async () => {
        calls += 1;
        await delay(50);
        return HttpResponse.json(stored(2, "Fresh"), { status: 201 });
      }),
    );
    const { user } = setup();
    await user.type(await box(), "Fresh");
    await user.dblClick(send());
    await screen.findByText("Fresh");
    expect(calls).toBe(1);
  });

  it("says the post is gone on a 404", async () => {
    serveAddFailure(404, errorBody("not_found", "x"));
    const { user } = setup();
    await user.type(await box(), "Typed");
    await user.click(send());
    expect(await screen.findByText("This post no longer exists")).toBeVisible();
    expect(await box()).toHaveValue("Typed");
  });
});
