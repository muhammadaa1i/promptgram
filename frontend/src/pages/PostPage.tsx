import { useParams } from "react-router";
import { ApiError } from "@/api/errors";
import { ErrorState } from "@/components/ErrorState";
import { NotFoundState } from "@/components/NotFoundState";
import { PostView } from "@/components/PostView";
import { PostViewSkeleton } from "@/components/PostViewSkeleton";
import { useIsAuthor } from "@/hooks/use-is-author";
import { usePost } from "@/hooks/use-post";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { parsePostId } from "@/routes/params";

export function PostPage() {
  const id = parsePostId(useParams()["id"]);
  if (id === null) return <NotFoundPage />;
  return <LoadedPostPage id={id} />;
}

// split so the hooks below run only for an id that can exist
function LoadedPostPage({ id }: { id: number }) {
  const post = usePost(id);
  const isAuthor = useIsAuthor(post.data?.author.username ?? "");

  if (post.data) return <PostView post={post.data} isAuthor={isAuthor} />;
  if (post.isError) {
    const gone = post.error instanceof ApiError && post.error.status === 404;
    if (gone) return <NotFoundState what="post" />;
    return <ErrorState onRetry={() => void post.refetch()} />;
  }
  return <PostViewSkeleton />;
}
