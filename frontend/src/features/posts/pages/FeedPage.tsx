import { useSearchParams } from "react-router";
import { ErrorState } from "@/shared/components/ErrorState";
import { MorePages } from "@/shared/components/MorePages";
import { pageItems } from "@/shared/lib/page-items";
import { FeedEmpty } from "../components/FeedEmpty";
import { FeedTabs } from "../components/FeedTabs";
import { PostCardList } from "../components/PostCardList";
import { PostSkeleton } from "../components/PostSkeleton";
import { useFeed } from "../hooks/use-feed";
import { readFeedScope } from "../lib/feed-scope";

export function FeedPage() {
  const [params] = useSearchParams();
  const scope = readFeedScope(params.get("feed"));
  const feed = useFeed(scope);
  if (feed.isError && !feed.data) {
    return <ErrorState onRetry={() => void feed.refetch()} />;
  }
  const posts = pageItems(feed.data);
  return (
    <main>
      <h1>Feed</h1>
      <FeedTabs scope={scope} />
      {feed.isPending ? <PostSkeleton /> : null}
      {feed.data && posts.length === 0 && !feed.hasNextPage ? (
        <FeedEmpty scope={scope} />
      ) : null}
      {posts.length > 0 ? <PostCardList posts={posts} /> : null}
      <MorePages query={feed} />
    </main>
  );
}
