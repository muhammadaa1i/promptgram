import { PostCardList, PostSkeleton } from "@/features/posts";
import { MorePages } from "@/shared/components/MorePages";
import { pageItems } from "@/shared/lib/page-items";
import { useSearchPosts } from "../hooks/use-search-posts";
import { toSearchError } from "../lib/to-search-error";
import { SearchEmpty } from "./SearchEmpty";
import { SearchError } from "./SearchError";

/** The posts that match `q`, newest first, with Load more. */
export function SearchResults({ q }: { q: string }) {
  const search = useSearchPosts(q);
  if (search.isError && !search.data) {
    return (
      <SearchError
        message={toSearchError(search.error)}
        onRetry={() => void search.refetch()}
      />
    );
  }
  const posts = pageItems(search.data);
  return (
    <section aria-label="Search results">
      {search.isPending ? <PostSkeleton /> : null}
      {search.data && posts.length === 0 && !search.hasNextPage ? (
        <SearchEmpty q={q} />
      ) : null}
      {posts.length > 0 ? <PostCardList posts={posts} /> : null}
      <MorePages query={search} what="results" />
    </section>
  );
}
