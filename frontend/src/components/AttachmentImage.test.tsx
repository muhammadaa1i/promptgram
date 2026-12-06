import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AttachmentImage } from "@/components/AttachmentImage";
import type { Attachment } from "@/api/attachment-schema";

const attachment: Attachment = {
  id: 7,
  post_id: 1,
  kind: "image",
  content_type: "image/png",
  original_name: "cat.png",
  size_bytes: 2048,
  url: "/api/v1/media/7",
  created_at: "2026-12-01T10:00:00Z",
};

describe("AttachmentImage", () => {
  it("shows the picture with its name as alt text", () => {
    render(<AttachmentImage attachment={attachment} />);
    const img = screen.getByRole("img", { name: "cat.png" });
    expect(img).toHaveAttribute("src", "/api/v1/media/7");
    expect(screen.queryByText("Image unavailable")).not.toBeInTheDocument();
  });

  it("swaps a broken picture for a note and keeps the caption", () => {
    render(<AttachmentImage attachment={attachment} />);
    fireEvent.error(screen.getByRole("img", { name: "cat.png" }));
    expect(screen.getByText("Image unavailable")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText(/cat\.png \(2 KB\)/)).toBeInTheDocument();
  });
});
