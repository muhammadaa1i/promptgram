interface EditCommentButtonProps {
  author: string;
  onEdit: () => void;
}

/** Start editing one's own comment. */
export function EditCommentButton({ author, onEdit }: EditCommentButtonProps) {
  return (
    <button
      type="button"
      aria-label={`Edit comment by ${author}`}
      onClick={onEdit}
    >
      Edit
    </button>
  );
}
