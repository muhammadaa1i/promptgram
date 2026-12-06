import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MorePages } from "./MorePages";

function setup(over: Partial<Parameters<typeof MorePages>[0]["query"]> = {}) {
  const fetchNextPage = vi.fn();
  const query = {
    hasNextPage: true,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    fetchNextPage,
    ...over,
  };
  render(<MorePages query={query} what="comments" />);
  return { fetchNextPage, user: userEvent.setup() };
}

describe("MorePages", () => {
  it("shows nothing on the last page", () => {
    setup({ hasNextPage: false });
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("loads the next page without restarting one on its way", async () => {
    const { fetchNextPage, user } = setup();
    await user.click(screen.getByRole("button", { name: "Load more" }));
    expect(fetchNextPage).toHaveBeenCalledWith({ cancelRefetch: false });
  });

  it("is disabled while a page is on its way", () => {
    setup({ isFetchingNextPage: true });
    expect(screen.getByRole("button", { name: "Load more" })).toBeDisabled();
  });

  it("says what failed and offers Try again", () => {
    setup({ isFetchNextPageError: true });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not load more comments.",
    );
    expect(screen.getByRole("button", { name: "Try again" })).toBeEnabled();
  });
});
