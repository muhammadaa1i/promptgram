import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { useSession as signIn } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { createQueryWrapper } from "@/test/query-wrapper";
import { CommentSection } from "./CommentSection";

const COMMENTS = "/api/v1/posts/5/comments";

function comment(id: number, body = `Comment ${id}`, author = "bo") {
  return {
    id,
    post_id: 5,
    author: { username: author },
    body,
    created_at: "2026-12-06T10:00:00Z",
  };
}

function serve(...items: ReturnType<typeof comment>[]) {
  server.use(
    http.get(COMMENTS, () => HttpResponse.json({ items, next_cursor: null })),
  );
}

function renderSection() {
  signIn();
  const { Wrapper } = createQueryWrapper();
  render(
    <MemoryRouter>
      <Wrapper>
        <CommentSection postId={5} />
      </Wrapper>
    </MemoryRouter>,
  );
}

const items = () => screen.findAllByRole("listitem");

describe("CommentSection", () => {
  it("shows a skeleton, then the comments oldest first", async () => {
    serve(comment(1, "First"), comment(2, "Second"));
    renderSection();
    expect(screen.getByTestId("comments-skeleton")).toBeInTheDocument();
    const list = await items();
    expect(list).toHaveLength(2);
    expect(list[0]).toHaveTextContent("First");
    expect(list[1]).toHaveTextContent("Second");
    expect(screen.queryByTestId("comments-skeleton")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Comments" })).toBeVisible();
  });

  it("links the author to the profile and shows the date", async () => {
    serve(comment(1, "Hi", "Bo"));
    renderSection();
    const [item] = await items();
    if (!item) throw new Error("no comment");
    const row = within(item);
    expect(row.getByRole("link", { name: "Bo" })).toHaveAttribute(
      "href",
      "/u/Bo",
    );
    expect(row.getByText("6 Dec 2026")).toBeVisible();
  });

  it("shows markup as plain text", async () => {
    const text = "<script>alert(1)</script> <b>x</b>";
    serve(comment(1, text));
    renderSection();
    const [item] = await items();
    expect(item).toHaveTextContent(text);
    expect(item?.querySelector("script, b")).toBeNull();
  });

  it("says there are no comments yet", async () => {
    serve();
    renderSection();
    expect(await screen.findByText("No comments yet")).toBeVisible();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("loads the next page on Load more and then hides the button", async () => {
    server.use(
      http.get(COMMENTS, ({ request }) => {
        const cursor = new URL(request.url).searchParams.get("cursor");
        return cursor === null
          ? HttpResponse.json({ items: [comment(1)], next_cursor: "c2" })
          : HttpResponse.json({ items: [comment(2)], next_cursor: null });
      }),
    );
    renderSection();
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Load more" }));
    await waitFor(() =>
      expect(screen.getAllByRole("listitem")).toHaveLength(2),
    );
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
  });

  it("keeps the loaded comments when the next page fails", async () => {
    let page2 = 0;
    server.use(
      http.get(COMMENTS, ({ request }) => {
        const cursor = new URL(request.url).searchParams.get("cursor");
        if (cursor === null) {
          return HttpResponse.json({ items: [comment(1)], next_cursor: "c2" });
        }
        page2 += 1;
        return page2 === 1
          ? HttpResponse.json(
              { code: "internal_error", message: "x" },
              { status: 500 },
            )
          : HttpResponse.json({ items: [comment(2)], next_cursor: null });
      }),
    );
    renderSection();
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Load more" }));
    expect(
      await screen.findByText(/Could not load more comments/),
    ).toBeVisible();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() =>
      expect(screen.getAllByRole("listitem")).toHaveLength(2),
    );
  });

  it("shows an error with Try again and recovers", async () => {
    server.use(
      http.get(COMMENTS, () =>
        HttpResponse.json(
          { code: "internal_error", message: "x" },
          { status: 500 },
        ),
      ),
    );
    renderSection();
    const user = userEvent.setup();
    expect(await screen.findByText(/Could not load comments/)).toBeVisible();
    serve(comment(1, "Back"));
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Back")).toBeVisible();
  });

  it("says the post is gone on a 404", async () => {
    server.use(
      http.get(COMMENTS, () =>
        HttpResponse.json({ code: "not_found", message: "x" }, { status: 404 }),
      ),
    );
    renderSection();
    expect(await screen.findByText(/This post no longer exists/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });
});
