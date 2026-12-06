import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "@/components/ConfirmDialog";

function setup(over: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) {
  const props = {
    open: true,
    title: "Delete this post?",
    confirmLabel: "Delete",
    busy: false,
    error: null,
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
    ...over,
  };
  const view = render(<ConfirmDialog {...props} />);
  return { ...props, ...view };
}

describe("ConfirmDialog", () => {
  it("is a modal dialog with a title, Cancel and a confirm button", () => {
    setup();
    const dialog = screen.getByRole("dialog", { name: "Delete this post?" });
    expect(dialog).toBeVisible();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Delete" })).toBeEnabled();
  });

  it("is hidden while closed", () => {
    setup({ open: false });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens and closes with the open prop", () => {
    const { rerender, ...props } = setup({ open: false });
    rerender(<ConfirmDialog {...props} open />);
    expect(screen.getByRole("dialog")).toBeVisible();
    rerender(<ConfirmDialog {...props} open={false} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("calls the handlers", async () => {
    const { onConfirm, onCancel } = setup();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("treats Escape (the dialog's cancel event) as Cancel", () => {
    const { onCancel } = setup();
    const event = new Event("cancel", { cancelable: true });
    screen.getByRole("dialog").dispatchEvent(event);
    expect(onCancel).toHaveBeenCalledOnce();
    // the app closes it through the prop, not the browser
    expect(event.defaultPrevented).toBe(true);
  });

  it("does not let Escape close it while sending", () => {
    const { onCancel } = setup({ busy: true });
    fireEvent(screen.getByRole("dialog"), new Event("cancel"));
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("disables both buttons while sending", () => {
    setup({ busy: true });
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Delet/ })).toBeDisabled();
  });

  it("shows an error inside the dialog", () => {
    setup({ error: "Could not delete the post. Try again." });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not delete the post. Try again.",
    );
  });
});
