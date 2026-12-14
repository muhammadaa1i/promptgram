import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { useSession } from "@/test/handlers";
import { server } from "@/test/msw-server";
import { makePage, makePost } from "@/test/post-fixtures";
import { renderApp } from "@/test/render";

const box = () => screen.findByRole("searchbox", { name: "Search posts" });

function countSearches() {
  const seen: (string | null)[] = [];
  server.use(
    http.get("/api/v1/posts", ({ request }) => {
      seen.push(new URL(request.url).searchParams.get("q"));
      return HttpResponse.json(makePage([makePost({ id: 2 })]));
    }),
  );
  return seen;
}

describe("SearchBox", () => {
  it("is in the header of every member page", async () => {
    useSession();
    renderApp("/posts/5");
    expect(await box()).toHaveValue("");
    expect(screen.getByRole("search")).toBeVisible();
  });

  it("takes at most 100 characters", async () => {
    useSession();
    renderApp("/posts/5");
    await userEvent.setup().type(await box(), "a".repeat(120));
    expect(screen.getByRole("searchbox")).toHaveValue("a".repeat(100));
  });

  it("Enter opens the results with q in the address", async () => {
    useSession();
    const seen = countSearches();
    const { router } = renderApp("/posts/5");
    const user = userEvent.setup();
    await user.type(await box(), "big prompt{Enter}");
    await waitFor(() => expect(router.state.location.pathname).toBe("/search"));
    expect(router.state.location.search).toBe("?q=big%20prompt");
    await screen.findByRole("article");
    expect(seen).toEqual(["big prompt"]);
  });

  it("does not leave the page while typing, only on Enter", async () => {
    useSession();
    const seen = countSearches();
    const { router } = renderApp("/posts/5");
    await userEvent.setup().type(await box(), "prompt");
    await new Promise((resolve) => setTimeout(resolve, 450));
    expect(router.state.location.pathname).toBe("/posts/5");
    expect(seen).toEqual([]);
  });

  it("starts with the q of the address", async () => {
    useSession();
    countSearches();
    renderApp("/search?q=paper");
    expect(await box()).toHaveValue("paper");
  });

  it("on the results, typing updates them once, after a pause", async () => {
    useSession();
    const seen = countSearches();
    const { router } = renderApp("/search?q=paper");
    const user = userEvent.setup();
    const field = await box();
    await screen.findByRole("article");
    await user.clear(field);
    await user.type(field, "robot");
    await waitFor(() => expect(router.state.location.search).toBe("?q=robot"));
    await waitFor(() => expect(seen).toEqual(["paper", "robot"]));
  });

  it("on the results, a text under 2 characters sends nothing", async () => {
    useSession();
    const seen = countSearches();
    const { router } = renderApp("/search?q=paper");
    const user = userEvent.setup();
    const field = await box();
    await screen.findByRole("article");
    await user.clear(field);
    await user.type(field, "r");
    await waitFor(() => expect(router.state.location.search).toBe("?q=r"));
    expect(
      await screen.findByText("Type at least 2 characters to search."),
    ).toBeVisible();
    expect(seen).toEqual(["paper"]);
  });

  it("follows the address when Back changes it", async () => {
    useSession();
    countSearches();
    const { router } = renderApp({ pathname: "/search", state: null });
    const user = userEvent.setup();
    await user.type(await box(), "one{Enter}");
    await screen.findByRole("article");
    await user.clear(await box());
    await user.type(await box(), "two{Enter}");
    await waitFor(() => expect(router.state.location.search).toBe("?q=two"));
    await router.navigate("/search?q=one");
    await waitFor(() =>
      expect(screen.getByRole("searchbox")).toHaveValue("one"),
    );
  });

  it("an empty Enter on the results clears q", async () => {
    useSession();
    countSearches();
    const { router } = renderApp("/search?q=paper");
    const user = userEvent.setup();
    await user.clear(await box());
    await user.type(screen.getByRole("searchbox"), "{Enter}");
    await waitFor(() => expect(router.state.location.search).toBe(""));
    expect(
      await screen.findByText("Type a word to search the posts."),
    ).toBeVisible();
  });

  it("drops a pending update when the member leaves the results", async () => {
    useSession();
    countSearches();
    const { router } = renderApp("/search?q=paper");
    const user = userEvent.setup();
    const field = await box();
    await user.type(field, "x");
    await router.navigate("/");
    await new Promise((resolve) => setTimeout(resolve, 450));
    expect(router.state.location.pathname).toBe("/");
  });
});
