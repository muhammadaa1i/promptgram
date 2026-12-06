import type { ReactNode } from "react";
import { ApiError } from "@/shared/api/errors";
import type { Post } from "@/api/post-schemas";
import { ErrorState } from "@/shared/components/ErrorState";
import { NotFoundState } from "@/shared/components/NotFoundState";
import { PostViewSkeleton } from "@/components/PostViewSkeleton";
import { usePost } from "@/hooks/use-post";

interface PostLoaderProps {
  id: number;
  children: (post: Post) => ReactNode;
}

/** Loads one post and shows the skeleton, the 404 view or the error with
 *  Try again; `children` draws the post once it is there. */
export function PostLoader({ id, children }: PostLoaderProps) {
  const post = usePost(id);
  if (post.data) return children(post.data);
  if (post.isError) {
    const gone = post.error instanceof ApiError && post.error.status === 404;
    if (gone) return <NotFoundState what="post" />;
    return <ErrorState onRetry={() => void post.refetch()} />;
  }
  return <PostViewSkeleton />;
}
