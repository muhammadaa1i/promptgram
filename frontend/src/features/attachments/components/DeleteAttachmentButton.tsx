import { ConfirmDialog } from "@/shared/components/ConfirmDialog";
import { useDeleteAttachmentFlow } from "../hooks/use-delete-attachment-flow";

interface DeleteAttachmentButtonProps {
  postId: number;
  id: number;
  name: string;
}

export function DeleteAttachmentButton({
  postId,
  id,
  name,
}: DeleteAttachmentButtonProps) {
  const flow = useDeleteAttachmentFlow(postId, id);
  return (
    <>
      <button type="button" onClick={flow.ask}>
        Delete {name}
      </button>
      <ConfirmDialog
        open={flow.step.kind === "asking"}
        title={`Delete ${name}?`}
        confirmLabel="Delete"
        busy={flow.busy}
        error={flow.step.kind === "asking" ? flow.step.error : null}
        onConfirm={flow.confirm}
        onCancel={flow.cancel}
      />
    </>
  );
}
