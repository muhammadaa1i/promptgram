import { formatDate } from "@/shared/lib/format-date";

/** "edited 7 Dec 2026", only for a comment whose text was changed. */
export function CommentEdited({ editedAt }: { editedAt: string | null }) {
  if (editedAt === null) return null;
  const date = formatDate(editedAt);
  return (
    <span>
      edited {date === "" ? null : <time dateTime={editedAt}>{date}</time>}
    </span>
  );
}
