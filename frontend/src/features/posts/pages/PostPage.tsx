import { useParams } from "react-router";
import type { Post } from "../api/post-schemas";
import { PostLoader } from "../components/PostLoader";
import { PostView } from "../components/PostView";
import { useIsAuthor } from "../hooks/use-is-author";
import { NotFoundPage } from "@/shared/components/NotFoundPage";
import { parsePostId } from "@/shared/lib/route-params";

export function PostPage() {
  const id = parsePostId(useParams()["id"]);
  if (id === null) return <NotFoundPage />;
  return (
    <PostLoader id={id}>{(post) => <OwnedPostView post={post} />}</PostLoader>
  );
}

function OwnedPostView({ post }: { post: Post }) {
  const isAuthor = useIsAuthor(post.author.username);
  return <PostView post={post} isAuthor={isAuthor} />;
}
