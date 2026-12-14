import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useSession } from "@/test/handlers";
import { renderApp } from "@/test/render";

async function heading() {
  return (await screen.findByRole("heading", { level: 1 })).textContent;
}

describe("routes", () => {
  it("/login and /register are for visitors", async () => {
    useSession(null);
    renderApp("/login");
    expect(await heading()).toBe("Log in");
  });

  it("/register shows its screen to a visitor", async () => {
    useSession(null);
    renderApp("/register");
    expect(await heading()).toBe("Register");
  });

  it.each([
    ["/", "Feed"],
    ["/posts/new", "New post"],
    ["/posts/7", "Post 7"],
    ["/posts/7/edit", "Edit post"],
    ["/search", "Search"],
    ["/u/anna_1", "anna_1"],
  ])("%s shows its screen to a member", async (path, title) => {
    useSession();
    renderApp(path);
    expect(await heading()).toBe(title);
  });

  it.each([
    "/nope",
    "/posts",
    "/posts/7/edit/extra",
    "/posts/abc",
    "/posts/0",
    "/posts/99999999999999999999",
    "/posts/abc/edit",
    "/u/ab",
    "/u/bad-name",
  ])("%s shows the not found screen", async (path) => {
    useSession();
    renderApp(path);
    expect(await heading()).toBe("Page not found");
    expect(screen.getByRole("link", { name: /feed/i })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
