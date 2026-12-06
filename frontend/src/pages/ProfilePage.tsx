import { useParams } from "react-router";
import { parseUsername } from "@/routes/params";
import { NotFoundPage } from "@/pages/NotFoundPage";

// Placeholder: the real screen arrives with its feature task.
export function ProfilePage() {
  const username = parseUsername(useParams()["username"]);
  if (username === null) return <NotFoundPage />;
  return (
    <main>
      <h1>{username}</h1>
    </main>
  );
}
