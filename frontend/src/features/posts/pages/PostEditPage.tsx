import { useParams } from "react-router";
import type { Post } from "../api/post-schemas";
import { EditPostForm } from "../components/EditPostForm";
import { ForbiddenState } from "../components/ForbiddenState";
import { PostLoader } from "../components/PostLoader";
import { useIsAuthor } from "../hooks/use-is-author";
import { NotFoundPage } from "@/shared/components/NotFoundPage";
import { parsePostId } from "@/shared/lib/route-params";

export function PostEditPage() {
  const id = parsePostId(useParams()["id"]);
  if (id === null) return <NotFoundPage />;
  return (
    <PostLoader id={id}>
      {(post) => <EditForOwner key={post.id} post={post} />}
    </PostLoader>
  );
}

// Decided on the loaded post, so the form never flashes for a stranger.
function EditForOwner({ post }: { post: Post }) {
  const isAuthor = useIsAuthor(post.author.username);
  if (!isAuthor) return <ForbiddenState postId={post.id} />;
  return <EditPostForm post={post} />;
}
