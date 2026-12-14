import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { commentsKey, postKey } from "@/shared/hooks/query-keys";
import { allowWrites, useSession as signIn } from "@/test/handlers";
import { errorBody } from "@/test/error-body";
import { server } from "@/test/msw-server";
import { makePost } from "@/test/post-fixtures";
import { createQueryWrapper } from "@/test/query-wrapper";
import { CommentSection } from "./CommentSection";

const COMMENTS = "/api/v1/posts/5/comments";
const ONE = "/api/v1/comments/1";

function stored(
  id: number,
  author: string,
  body: string,
  edited_at: string | null = null,
) {
  return {
    id,
    post_id: 5,
    author: { id: 2, username: author },
    body,
    created_at: "2026-12-06T10:00:00Z",
    edited_at,
  };
}

function serveList(
  items = [stored(1, "anna", "Mine"), stored(2, "bo", "Theirs")],
) {
  server.use(
    http.get(COMMENTS, () => HttpResponse.json({ items, next_cursor: null })),
  );
}

function setup(items?: ReturnType<typeof stored>[]) {
  signIn();
  allowWrites();
  serveList(items);
  const { queryClient, Wrapper } = createQueryWrapper();
  queryClient.setQueryData(postKey(5), makePost({ id: 5, comment_count: 2 }));
  render(
    <MemoryRouter>
      <Wrapper>
        <CommentSection postId={5} />
      </Wrapper>
    </MemoryRouter>,
  );
  return { queryClient, user: userEvent.setup() };
}

const editButton = () =>
  screen.findByRole("button", { name: "Edit comment by anna" });
const box = () => screen.findByRole("textbox", { name: "Edit your comment" });
const save = () => screen.getByRole("button", { name: "Save" });

type User = ReturnType<typeof userEvent.setup>;

async function startEdit(user: User) {
  await user.click(await editButton());
  return box();
}

async function typeOver(user: User, text: string) {
  const field = await startEdit(user);
  await user.clear(field);
  if (text !== "") await user.type(field, text);
}

function servePatch(onBody?: (body: unknown) => void) {
  server.use(
    http.patch(ONE, async ({ request }) => {
      const sent: unknown = await request.json();
      onBody?.(sent);
      const text =
        typeof sent === "object" && sent !== null && "body" in sent
          ? String(sent.body).trim()
          : "";
      return HttpResponse.json(stored(1, "anna", text, "2026-12-07T09:00:00Z"));
    }),
  );
}

describe("CommentSection: edit", () => {
  it("offers Edit on my own comments only", async () => {
    setup();
    await editButton();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(
      screen.getAllByRole("button", { name: /^Edit comment/ }),
    ).toHaveLength(1);
    expect(
      screen.queryByRole("button", { name: "Edit comment by bo" }),
    ).toBeNull();
  });

  it("opens a box with the current text and Save / Cancel", async () => {
    const { user } = setup();
    const field = await startEdit(user);
    expect(field).toHaveValue("Mine");
    expect(save()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
    expect(
      screen.queryByRole("button", { name: "Edit comment by anna" }),
    ).toBeNull();
  });

  it("saves the new text, shows 'edited' and closes the box", async () => {
    let sent: unknown = null;
    servePatch((body) => (sent = body));
    const { queryClient, user } = setup();
    await typeOver(user, "Better");
    await user.click(save());
    expect(await screen.findByText("Better")).toBeVisible();
    expect(sent).toEqual({ body: "Better" });
    expect(screen.queryByRole("textbox", { name: "Edit your comment" })).toBe(
      null,
    );
    const mine = screen.getByRole("listitem", { name: "Comment by anna" });
    expect(mine).toHaveTextContent("edited 7 Dec 2026");
    expect(
      screen.getByRole("listitem", { name: "Comment by bo" }),
    ).not.toHaveTextContent("edited");
    expect(queryClient.getQueryData(postKey(5))).toMatchObject({
      comment_count: 2,
    });
  });

  it("updates the cached list without asking for it again", async () => {
    servePatch();
    const { queryClient, user } = setup();
    await typeOver(user, "Better");
    await user.click(save());
    await screen.findByText("Better");
    const cached = queryClient.getQueryData<{
      pages: { items: { body: string; edited_at: string | null }[] }[];
    }>(commentsKey(5));
    expect(cached?.pages[0]?.items[0]).toMatchObject({
      body: "Better",
      edited_at: "2026-12-07T09:00:00Z",
    });
    expect(cached?.pages[0]?.items).toHaveLength(2);
  });

  it("shows 'edited' on a comment that already was", async () => {
    setup([stored(1, "anna", "Mine", "2026-12-07T09:00:00Z")]);
    const item = await screen.findByRole("listitem", {
      name: "Comment by anna",
    });
    expect(item).toHaveTextContent("edited 7 Dec 2026");
  });

  it("keeps Save off while the text is unchanged, blank or only spaces", async () => {
    const { user } = setup();
    const field = await startEdit(user);
    await user.type(field, "  ");
    expect(save()).toBeDisabled();
    await user.clear(field);
    expect(save()).toBeDisabled();
    await user.type(field, "   ");
    expect(save()).toBeDisabled();
    await user.clear(field);
    await user.type(field, "Mine!");
    expect(save()).toBeEnabled();
  });

  it("cancel closes the box, sends nothing and keeps the text", async () => {
    let calls = 0;
    server.use(
      http.patch(ONE, () => {
        calls += 1;
        return HttpResponse.json(stored(1, "anna", "x"));
      }),
    );
    const { user } = setup();
    await typeOver(user, "Something else");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("Mine")).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Edit your comment" })).toBe(
      null,
    );
    expect(calls).toBe(0);
    await user.click(await editButton());
    expect(await box()).toHaveValue("Mine");
  });

  it("disables Save and Cancel while saving and sends once", async () => {
    let patches = 0;
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.patch(ONE, async () => {
        patches += 1;
        await gate;
        return HttpResponse.json(stored(1, "anna", "Better", "2026-12-07"));
      }),
    );
    const { user } = setup();
    await typeOver(user, "Better");
    await user.dblClick(save());
    expect(
      await screen.findByRole("button", { name: "Saving…" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    release();
    await screen.findByText("Better");
    expect(patches).toBe(1);
  });

  it("shows a 400 on body under the box and keeps the text", async () => {
    server.use(
      http.patch(ONE, () =>
        HttpResponse.json(
          errorBody("validation_error", "Invalid", { body: "Too long" }),
          { status: 400 },
        ),
      ),
    );
    const { user } = setup();
    await typeOver(user, "Better");
    await user.click(save());
    expect(await screen.findByText("Too long")).toBeVisible();
    expect(
      screen.getByRole("textbox", { name: "Edit your comment" }),
    ).toHaveValue("Better");
  });

  it("keeps the text and the box on a 500, then saves on retry", async () => {
    server.use(
      http.patch(ONE, () =>
        HttpResponse.json(errorBody("internal_error", "boom"), {
          status: 500,
        }),
      ),
    );
    const { user } = setup();
    await typeOver(user, "Better");
    await user.click(save());
    expect(
      await screen.findByText("Something went wrong. Try again."),
    ).toBeVisible();
    expect(
      screen.getByRole("textbox", { name: "Edit your comment" }),
    ).toHaveValue("Better");
    expect(save()).toBeEnabled();
    servePatch();
    await user.click(save());
    expect(await screen.findByText("Better")).toBeVisible();
  });

  it("keeps the text when the network fails", async () => {
    server.use(http.patch(ONE, () => HttpResponse.error()));
    const { user } = setup();
    await typeOver(user, "Better");
    await user.click(save());
    expect(
      await screen.findByText("Cannot reach the server. Try again."),
    ).toBeVisible();
    expect(
      screen.getByRole("textbox", { name: "Edit your comment" }),
    ).toHaveValue("Better");
  });

  it("on a 404 says so, closes the box and reads the list again", async () => {
    let lists = 0;
    server.use(
      http.get(COMMENTS, () => {
        lists += 1;
        return HttpResponse.json({
          items: lists === 1 ? [stored(1, "anna", "Mine")] : [],
          next_cursor: null,
        });
      }),
      http.patch(ONE, () =>
        HttpResponse.json(errorBody("not_found", "gone"), { status: 404 }),
      ),
    );
    signIn();
    allowWrites();
    const { Wrapper } = createQueryWrapper();
    render(
      <MemoryRouter>
        <Wrapper>
          <CommentSection postId={5} />
        </Wrapper>
      </MemoryRouter>,
    );
    const user = userEvent.setup();
    await typeOver(user, "Better");
    await user.click(save());
    expect(
      await screen.findByText("This comment no longer exists."),
    ).toBeVisible();
    await waitFor(() => expect(screen.queryByText("Mine")).toBeNull());
    expect(lists).toBe(2);
  });

  it("on a 403 says so, closes the box and reads the list again", async () => {
    let lists = 0;
    server.use(
      http.get(COMMENTS, () => {
        lists += 1;
        return HttpResponse.json({
          items: [stored(1, "anna", "Mine")],
          next_cursor: null,
        });
      }),
      http.patch(ONE, () =>
        HttpResponse.json(errorBody("forbidden", "no"), { status: 403 }),
      ),
    );
    signIn();
    allowWrites();
    const { Wrapper } = createQueryWrapper();
    render(
      <MemoryRouter>
        <Wrapper>
          <CommentSection postId={5} />
        </Wrapper>
      </MemoryRouter>,
    );
    const user = userEvent.setup();
    await typeOver(user, "Better");
    await user.click(save());
    expect(
      await screen.findByText("You can only edit your own comments."),
    ).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Edit your comment" })).toBe(
      null,
    );
    await waitFor(() => expect(lists).toBe(2));
  });

  it("does not offer Edit to a guest", async () => {
    signIn(null);
    serveList();
    const { Wrapper } = createQueryWrapper();
    render(
      <MemoryRouter>
        <Wrapper>
          <CommentSection postId={5} />
        </Wrapper>
      </MemoryRouter>,
    );
    await screen.findByText("Mine");
    expect(screen.queryByRole("button", { name: /^Edit comment/ })).toBe(null);
  });
});
