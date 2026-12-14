import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { feedKey, postKey, savedKey } from "@/shared/hooks/query-keys";
import { allowWrites, useSession } from "@/test/handlers";
import { errorBody } from "@/test/error-body";
import { server } from "@/test/msw-server";
import { makePage, makePost } from "@/test/post-fixtures";
import { createQueryWrapper } from "@/test/query-wrapper";
import { useQuery } from "@tanstack/react-query";
import { SaveButton } from "./SaveButton";

const URL = "/api/v1/posts/1/bookmark";

/** Shows the button the way the post page does: from the cached post. */
function Harness({ author = "bo" }: { author?: string }) {
  const { data } = useQuery<ReturnType<typeof makePost>>({
    queryKey: postKey(1),
    queryFn: () => Promise.reject(new Error("seeded")),
    staleTime: Infinity,
  });
  if (!data) return null;
  return (
    <SaveButton
      id={data.id}
      author={author}
      bookmarked_by_me={data.bookmarked_by_me}
    />
  );
}

function setup(over = {}, author?: string) {
  allowWrites();
  const { queryClient, Wrapper } = createQueryWrapper();
  queryClient.setQueryData(postKey(1), makePost({ ...over }));
  queryClient.setQueryData(feedKey, {
    pages: [makePage([makePost({ ...over })])],
    pageParams: [undefined],
  });
  render(<Harness {...(author ? { author } : {})} />, { wrapper: Wrapper });
  return { queryClient, user: userEvent.setup() };
}

const save = () => screen.findByRole("button", { name: "Save" });

function answer(bookmarked: boolean, ms = 0) {
  return async () => {
    await delay(ms);
    return HttpResponse.json({ bookmarked });
  };
}

function fail(status: number, code: string, headers?: HeadersInit) {
  return () =>
    HttpResponse.json(errorBody(code, "x"), {
      status,
      ...(headers ? { headers } : {}),
    });
}

describe("SaveButton", () => {
  it("is named Save, unpressed, on another member's post", async () => {
    useSession();
    setup();
    expect(await save()).toHaveAttribute("aria-pressed", "false");
  });

  it("shows Saved when the post is already saved", async () => {
    useSession();
    setup({ bookmarked_by_me: true });
    expect(
      await screen.findByRole("button", { name: "Saved" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("is hidden on my own post", async () => {
    useSession();
    setup({}, "Anna");
    await waitFor(() => expect(screen.queryByRole("button")).toBeNull());
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("is hidden for a visitor", async () => {
    useSession(null);
    setup();
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("flips at once, before the answer comes", async () => {
    useSession();
    server.use(http.put(URL, answer(true, 200)));
    const { user } = setup();
    await user.click(await save());
    const button = await screen.findByRole("button", { name: "Saved" });
    expect(button).toHaveAttribute("aria-busy", "true");
    await waitFor(() => expect(button).toHaveAttribute("aria-busy", "false"));
  });

  it("patches the post, the feed and marks the saved list stale", async () => {
    useSession();
    server.use(http.put(URL, answer(true)));
    const { queryClient, user } = setup();
    queryClient.setQueryData(savedKey, {
      pages: [makePage([])],
      pageParams: [undefined],
    });
    await user.click(await save());
    await screen.findByRole("button", { name: "Saved" });
    await waitFor(() =>
      expect(queryClient.getQueryState(savedKey)?.isInvalidated).toBe(true),
    );
    expect(queryClient.getQueryData(postKey(1))).toMatchObject({
      bookmarked_by_me: true,
    });
    const feed = queryClient.getQueryData<{
      pages: { items: { bookmarked_by_me: boolean }[] }[];
    }>(feedKey);
    expect(feed?.pages[0]?.items[0]?.bookmarked_by_me).toBe(true);
  });

  it("unsaves with DELETE", async () => {
    useSession();
    let method = "";
    server.use(
      http.delete(URL, ({ request }) => {
        method = request.method;
        return HttpResponse.json({ bookmarked: false });
      }),
    );
    const { user } = setup({ bookmarked_by_me: true });
    await user.click(await screen.findByRole("button", { name: "Saved" }));
    await save();
    expect(method).toBe("DELETE");
  });

  it("makes one request for a double click", async () => {
    useSession();
    let puts = 0;
    server.use(
      http.put(URL, async () => {
        puts += 1;
        await delay(50);
        return HttpResponse.json({ bookmarked: true });
      }),
    );
    const { user } = setup();
    await user.dblClick(await save());
    await screen.findByRole("button", { name: "Saved" });
    await waitFor(() =>
      expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "false"),
    );
    expect(puts).toBe(1);
  });

  it.each([
    [404, "not_found", "This post no longer exists"],
    [403, "forbidden", "You cannot save this post"],
    [422, "validation_error", "Something went wrong. Try again."],
    [500, "internal_error", "Could not save the post"],
  ])("rolls back and says why on a %i", async (status, code, text) => {
    useSession();
    server.use(http.put(URL, fail(status, code)));
    const { queryClient, user } = setup();
    await user.click(await save());
    expect(await screen.findByRole("alert")).toHaveTextContent(text);
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(queryClient.getQueryData(postKey(1))).toMatchObject({
      bookmarked_by_me: false,
    });
  });

  it("says to wait on a 429 and puts the state back", async () => {
    useSession();
    server.use(
      http.put(URL, fail(429, "rate_limited", { "Retry-After": "7" })),
    );
    const { user } = setup();
    await user.click(await save());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many saves. Try again in 7 s.",
    );
    expect(screen.getByRole("button", { name: "Save" })).toBeVisible();
  });

  it("rolls back when the network fails, and clears the text on retry", async () => {
    useSession();
    server.use(http.put(URL, () => HttpResponse.error()));
    const { user } = setup();
    await user.click(await save());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not save the post",
    );
    server.use(http.put(URL, answer(true)));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByRole("button", { name: "Saved" });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("puts a post saved elsewhere back if unsave fails", async () => {
    useSession();
    server.use(http.delete(URL, fail(500, "internal_error")));
    const { user } = setup({ bookmarked_by_me: true });
    await user.click(await screen.findByRole("button", { name: "Saved" }));
    await screen.findByRole("alert");
    expect(screen.getByRole("button", { name: "Saved" })).toBeVisible();
  });
});
