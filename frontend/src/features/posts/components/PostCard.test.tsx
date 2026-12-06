import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { PostCard } from "./PostCard";
import { makePost } from "@/test/post-fixtures";
import type { Post } from "../api/post-schemas";

function show(over: Partial<Post> = {}) {
  render(
    <MemoryRouter>
      <PostCard post={makePost(over)} />
    </MemoryRouter>,
  );
}

describe("PostCard", () => {
  it("shows title, author, model, date and counts", () => {
    show({
      id: 7,
      title: "Summarise a paper",
      like_count: 3,
      comment_count: 2,
      created_at: new Date(2026, 11, 6, 12).toISOString(),
    });
    expect(
      screen.getByRole("link", { name: "Summarise a paper" }),
    ).toHaveAttribute("href", "/posts/7");
    expect(screen.getByRole("link", { name: "anna" })).toHaveAttribute(
      "href",
      "/u/anna",
    );
    expect(screen.getByText("gpt-4o")).toBeInTheDocument();
    expect(screen.getByText("6 Dec 2026")).toBeInTheDocument();
    expect(screen.getByText("3 likes")).toBeInTheDocument();
    expect(screen.getByText("2 comments")).toBeInTheDocument();
  });

  it("uses the singular for one and for none", () => {
    show({ like_count: 1, comment_count: 0 });
    expect(screen.getByText("1 like")).toBeInTheDocument();
    expect(screen.getByText("0 comments")).toBeInTheDocument();
  });

  it("marks an edited post", () => {
    show({ edited: true, updated_at: "2026-12-07T10:00:00Z" });
    expect(screen.getByText("(edited)")).toBeInTheDocument();
  });

  it("has no edited mark for a post never edited", () => {
    show({ edited: false });
    expect(screen.queryByText("(edited)")).not.toBeInTheDocument();
  });

  it("shows the prompt exactly as stored, as text only", () => {
    const prompt = "<b>Line one</b>\n\n  indented   line";
    show({ prompt, title: "<i>x</i>" });
    expect(
      screen.getByText((_, el) => el?.textContent === prompt),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "<i>x</i>" })).toBeInTheDocument();
    expect(document.querySelector("b, i")).toBeNull();
  });
});
