import { Link } from "react-router";
import { DeleteButton } from "@/components/DeleteButton";

/** Edit and delete: shown to the author only. */
export function AuthorActions({ id, author }: { id: number; author: string }) {
  return (
    <>
      <Link to={`/posts/${id}/edit`}>Edit</Link>
      <DeleteButton id={id} author={author} />
    </>
  );
}
