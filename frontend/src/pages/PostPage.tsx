import { useParams } from "react-router";
import { parsePostId } from "@/routes/params";
import { NotFoundPage } from "@/pages/NotFoundPage";

// Placeholder: the real screen arrives with its feature task.
export function PostPage() {
  const id = parsePostId(useParams()["id"]);
  if (id === null) return <NotFoundPage />;
  return (
    <main>
      <h1>Post {id}</h1>
    </main>
  );
}
