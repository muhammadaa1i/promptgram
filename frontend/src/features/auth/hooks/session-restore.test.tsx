import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useSession } from "@/test/handlers";
import { renderApp } from "@/test/render";

/** What the browser fires when a page comes back from Back/Forward. */
function pageshow(persisted: boolean) {
  const event = new Event("pageshow");
  Object.defineProperty(event, "persisted", { value: persisted });
  window.dispatchEvent(event);
}

describe("a page restored from the back/forward cache", () => {
  it("asks the API who is logged in, and leaves for /login when nobody is", async () => {
    useSession();
    const { router } = renderApp("/");
    await screen.findByRole("heading", { level: 1, name: "Feed" });
    useSession(null); // logged out meanwhile, as after Logout then Back
    pageshow(true);
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
  });

  it("does nothing on a normal page show", async () => {
    useSession();
    const { router } = renderApp("/");
    await screen.findByRole("heading", { level: 1, name: "Feed" });
    useSession(null);
    pageshow(false);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(router.state.location.pathname).toBe("/");
  });

  it("keeps a member who is still logged in where they are", async () => {
    useSession();
    const { router } = renderApp("/");
    await screen.findByRole("heading", { level: 1, name: "Feed" });
    pageshow(true);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(router.state.location.pathname).toBe("/");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Feed");
  });
});
