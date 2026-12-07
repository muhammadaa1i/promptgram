import { useQuery } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { feedKey, postKey } from "@/shared/hooks/query-keys";
import { allowWrites } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makePage, makePost } from "@/test/post-fixtures";
import { createQueryWrapper } from "@/test/query-wrapper";
import { LikeButton } from "./LikeButton";

const LIKE = "/api/v1/posts/1/like";

/** Shows the button the way the post page does: from the cached post. */
function Harness() {
  const { data } = useQuery<ReturnType<typeof makePost>>({
    queryKey: postKey(1),
    queryFn: () => Promise.reject(new Error("seeded")),
    staleTime: Infinity,
  });
  if (!data) return null;
  return (
    <>
      <LikeButton
        id={data.id}
        liked_by_me={data.liked_by_me}
        like_count={data.like_count}
      />
      <p data-testid="count">{data.like_count}</p>
    </>
  );
}

function setup(over = {}) {
  allowWrites();
  const { queryClient, Wrapper } = createQueryWrapper();
  queryClient.setQueryData(postKey(1), makePost({ like_count: 2, ...over }));
  render(<Harness />, { wrapper: Wrapper });
  return { queryClient, user: userEvent.setup() };
}

function answer(liked: boolean, like_count: number, ms = 0) {
  return async () => {
    await delay(ms);
    return HttpResponse.json({ liked, like_count });
  };
}

function fail(status: number, code: string) {
  return () => HttpResponse.json({ code, message: "x" }, { status });
}

describe("LikeButton", () => {
  it("starts unpressed, named Like", () => {
    setup();
    const button = screen.getByRole("button", { name: "Like" });
    expect(button).toHaveAttribute("aria-pressed", "false");
  });

  it("flips at once, before the answer comes", async () => {
    server.use(http.put(LIKE, answer(true, 3, 200)));
    const { user } = setup();

    await user.click(screen.getByRole("button", { name: "Like" }));

    const button = await screen.findByRole("button", { name: "Liked" });
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(screen.getByTestId("count")).toHaveTextContent("3");
    await waitFor(() => expect(button).toHaveAttribute("aria-busy", "false"));
  });

  it("takes the count of the server over the guess", async () => {
    server.use(http.put(LIKE, answer(true, 7)));
    const { user } = setup();

    await user.click(screen.getByRole("button", { name: "Like" }));

    await waitFor(() =>
      expect(screen.getByTestId("count")).toHaveTextContent("7"),
    );
    expect(screen.getByRole("button", { name: "Liked" })).toBeInTheDocument();
  });

  it("takes the like back", async () => {
    server.use(http.delete(LIKE, answer(false, 1)));
    const { user } = setup({ liked_by_me: true });

    await user.click(screen.getByRole("button", { name: "Liked" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Like" })).toHaveAttribute(
        "aria-pressed",
        "false",
      ),
    );
    expect(screen.getByTestId("count")).toHaveTextContent("1");
  });

  it("works on the post of the member", async () => {
    server.use(http.put(LIKE, answer(true, 3)));
    const { user } = setup({ author: { id: 1, username: "anna" } });

    await user.click(screen.getByRole("button", { name: "Like" }));

    expect(await screen.findByRole("button", { name: "Liked" })).toBeVisible();
  });

  it("puts everything back and says so when the server fails", async () => {
    server.use(http.put(LIKE, fail(500, "internal_error")));
    const { user } = setup();

    await user.click(screen.getByRole("button", { name: "Like" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not save your like",
    );
    expect(screen.getByRole("button", { name: "Like" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByTestId("count")).toHaveTextContent("2");
  });

  it("says so when the server cannot be reached", async () => {
    server.use(http.put(LIKE, () => HttpResponse.error()));
    const { user } = setup();

    await user.click(screen.getByRole("button", { name: "Like" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not save your like",
    );
  });

  it("says the post is gone on 404 and marks the post stale", async () => {
    server.use(http.put(LIKE, fail(404, "not_found")));
    const { queryClient, user } = setup();

    await user.click(screen.getByRole("button", { name: "Like" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This post no longer exists",
    );
    await waitFor(() =>
      expect(queryClient.getQueryState(postKey(1))?.isInvalidated).toBe(true),
    );
  });

  it("clears the text on the next click", async () => {
    let calls = 0;
    server.use(
      http.put(LIKE, () => {
        calls += 1;
        return calls === 1
          ? fail(500, "internal_error")()
          : HttpResponse.json({ liked: true, like_count: 3 });
      }),
    );
    const { user } = setup();

    await user.click(screen.getByRole("button", { name: "Like" }));
    await screen.findByRole("alert");
    await user.click(screen.getByRole("button", { name: "Like" }));

    await waitFor(() =>
      expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
    );
    expect(await screen.findByRole("button", { name: "Liked" })).toBeVisible();
  });

  it("sends one request for a double click", async () => {
    let calls = 0;
    server.use(
      http.put(LIKE, async () => {
        calls += 1;
        await delay(50);
        return HttpResponse.json({ liked: true, like_count: 3 });
      }),
    );
    const { user } = setup();
    const button = screen.getByRole("button", { name: "Like" });

    await user.dblClick(button);

    await waitFor(() => expect(button).toHaveAttribute("aria-busy", "false"));
    expect(calls).toBe(1);
  });

  it("keeps the other cached lists in step", async () => {
    server.use(http.put(LIKE, answer(true, 3)));
    const { queryClient, user } = setup();
    queryClient.setQueryData(feedKey, {
      pages: [{ ...makePage([makePost({ like_count: 2 })]) }],
      pageParams: [undefined],
    });

    await user.click(screen.getByRole("button", { name: "Like" }));

    await waitFor(() => {
      const feed = queryClient.getQueryData<{
        pages: { items: { like_count: number; liked_by_me: boolean }[] }[];
      }>(feedKey);
      expect(feed?.pages[0]?.items[0]).toMatchObject({
        like_count: 3,
        liked_by_me: true,
      });
    });
  });
});
