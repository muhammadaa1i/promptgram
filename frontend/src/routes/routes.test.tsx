import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { routes } from "@/routes/routes";

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
}

function heading() {
  return screen.getByRole("heading", { level: 1 }).textContent;
}

describe("routes", () => {
  it.each([
    ["/login", "Log in"],
    ["/register", "Register"],
    ["/", "Feed"],
    ["/posts/new", "New post"],
    ["/posts/7", "Post 7"],
    ["/posts/7/edit", "Edit post 7"],
    ["/u/anna_1", "anna_1"],
  ])("%s shows its screen", (path, title) => {
    open(path);
    expect(heading()).toBe(title);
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
  ])("%s shows the not found screen", (path) => {
    open(path);
    expect(heading()).toBe("Page not found");
    expect(screen.getByRole("link", { name: /feed/i })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
