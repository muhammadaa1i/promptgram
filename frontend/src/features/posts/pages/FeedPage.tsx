import { EmptyFeed } from "../components/EmptyFeed";
import { ErrorState } from "@/shared/components/ErrorState";
import { MorePages } from "@/shared/components/MorePages";
import { PostCardList } from "../components/PostCardList";
import { PostSkeleton } from "../components/PostSkeleton";
import { pageItems } from "@/shared/lib/page-items";
import { useFeed } from "../hooks/use-feed";

export function FeedPage() {
  const feed = useFeed();
  if (feed.isError && !feed.data) {
    return <ErrorState onRetry={() => void feed.refetch()} />;
  }
  const posts = pageItems(feed.data);
  return (
    <main>
      <h1>Feed</h1>
      {feed.isPending ? <PostSkeleton /> : null}
      {feed.data && posts.length === 0 && !feed.hasNextPage ? (
        <EmptyFeed />
      ) : null}
      {posts.length > 0 ? <PostCardList posts={posts} /> : null}
      <MorePages query={feed} />
    </main>
  );
}
