import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useModalDialog } from "./use-modal-dialog";

interface ProbeProps {
  open: boolean;
  busy?: boolean;
  onCancel?: () => void;
}

function Probe({ open, busy = false, onCancel = () => undefined }: ProbeProps) {
  const { ref, handleCancel } = useModalDialog(open, busy, onCancel);
  return <dialog ref={ref} onCancel={handleCancel} />;
}

function dialogOf(container: HTMLElement): HTMLDialogElement {
  const dialog = container.querySelector("dialog");
  if (!dialog) throw new Error("no dialog rendered");
  return dialog;
}

describe("useModalDialog", () => {
  it("opens and closes the dialog with the open flag", () => {
    const { container, rerender } = render(<Probe open={false} />);
    expect(dialogOf(container).open).toBe(false);
    rerender(<Probe open />);
    expect(dialogOf(container).open).toBe(true);
    rerender(<Probe open={false} />);
    expect(dialogOf(container).open).toBe(false);
  });

  it("turns Escape into onCancel and keeps the browser from closing", () => {
    const onCancel = vi.fn();
    const { container } = render(<Probe open onCancel={onCancel} />);
    const notPrevented = fireEvent(
      dialogOf(container),
      new Event("cancel", { cancelable: true }),
    );
    expect(notPrevented).toBe(false);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("ignores Escape while busy", () => {
    const onCancel = vi.fn();
    const { container } = render(<Probe open busy onCancel={onCancel} />);
    fireEvent(dialogOf(container), new Event("cancel", { cancelable: true }));
    expect(onCancel).not.toHaveBeenCalled();
  });
});
