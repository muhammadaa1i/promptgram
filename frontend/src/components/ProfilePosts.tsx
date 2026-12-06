import { LoadMoreButton } from "@/shared/components/LoadMoreButton";
import { PostCardList } from "@/components/PostCardList";
import { PostSkeleton } from "@/components/PostSkeleton";
import { ProfilePostsError } from "@/components/ProfilePostsError";
import { loadMoreState } from "@/shared/lib/load-more-state";
import { useUserPosts } from "@/hooks/use-user-posts";

/** The posts of one member, newest first, with Load more. */
export function ProfilePosts({ username }: { username: string }) {
  const posts = useUserPosts(username);
  if (posts.isPending) return <PostSkeleton />;
  if (posts.isError && !posts.data) {
    return <ProfilePostsError onRetry={() => void posts.refetch()} />;
  }
  const items = posts.data?.pages.flatMap((page) => page.items) ?? [];
  if (items.length === 0 && !posts.hasNextPage) return <p>No posts yet</p>;
  return (
    <>
      <PostCardList posts={items} />
      {posts.hasNextPage ? (
        <LoadMoreButton
          state={loadMoreState(posts)}
          // a second click while a page is on its way must not restart it
          onClick={() => void posts.fetchNextPage({ cancelRefetch: false })}
        />
      ) : null}
    </>
  );
}
