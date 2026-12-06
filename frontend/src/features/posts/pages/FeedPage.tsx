import { EmptyFeed } from "../components/EmptyFeed";
import { ErrorState } from "@/shared/components/ErrorState";
import { LoadMoreButton } from "@/shared/components/LoadMoreButton";
import { PostCardList } from "../components/PostCardList";
import { PostSkeleton } from "../components/PostSkeleton";
import { loadMoreState } from "@/shared/lib/load-more-state";
import { useFeed } from "../hooks/use-feed";

export function FeedPage() {
  const feed = useFeed();
  if (feed.isError && !feed.data) {
    return <ErrorState onRetry={() => void feed.refetch()} />;
  }
  const posts = feed.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <main>
      <h1>Feed</h1>
      {feed.isPending ? <PostSkeleton /> : null}
      {feed.data && posts.length === 0 && !feed.hasNextPage ? (
        <EmptyFeed />
      ) : null}
      {posts.length > 0 ? <PostCardList posts={posts} /> : null}
      {feed.hasNextPage ? (
        <LoadMoreButton
          state={loadMoreState(feed)}
          // a second click while a page is on its way must not restart it
          onClick={() => void feed.fetchNextPage({ cancelRefetch: false })}
        />
      ) : null}
    </main>
  );
}
