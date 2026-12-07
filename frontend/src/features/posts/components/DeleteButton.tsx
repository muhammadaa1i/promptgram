import { useDeleteFlow } from "../hooks/use-delete-flow";
import { ConfirmDialog } from "@/shared/components/ConfirmDialog";

interface DeleteButtonProps {
  id: number;
  author: string;
}

export function DeleteButton({ id, author }: DeleteButtonProps) {
  const flow = useDeleteFlow(id, author);
  const asking = flow.step.kind === "asking";
  return (
    <>
      <button type="button" onClick={flow.ask}>
        Delete post
      </button>
      <ConfirmDialog
        open={asking}
        title="Delete this post?"
        confirmLabel="Delete"
        busy={flow.busy}
        error={flow.step.kind === "asking" ? flow.step.error : null}
        onConfirm={flow.confirm}
        onCancel={flow.cancel}
      />
    </>
  );
}
