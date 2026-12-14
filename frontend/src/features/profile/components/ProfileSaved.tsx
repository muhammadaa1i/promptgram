import { PostCardList, PostSkeleton } from "@/features/posts";
import { MorePages } from "@/shared/components/MorePages";
import { pageItems } from "@/shared/lib/page-items";
import { useSavedPosts } from "../hooks/use-saved-posts";
import { ProfilePostsError } from "./ProfilePostsError";

/** The member's saved posts, with Load more. Own profile only. */
export function ProfileSaved() {
  const posts = useSavedPosts(true);
  if (posts.isPending) return <PostSkeleton />;
  if (posts.isError && !posts.data) {
    return <ProfilePostsError onRetry={() => void posts.refetch()} />;
  }
  const items = pageItems(posts.data);
  if (items.length === 0 && !posts.hasNextPage) {
    return <p>Nothing saved yet</p>;
  }
  return (
    <>
      <PostCardList posts={items} />
      <MorePages query={posts} what="posts" />
    </>
  );
}
