import { MorePages } from "@/shared/components/MorePages";
import { PostCardList } from "@/features/posts";
import { PostSkeleton } from "@/features/posts";
import { ProfilePostsError } from "./ProfilePostsError";
import { pageItems } from "@/shared/lib/page-items";
import notice from "@/shared/components/notice.module.css";
import { useUserPosts } from "../hooks/use-user-posts";

/** The posts of one member, newest first, with Load more. */
export function ProfilePosts({ username }: { username: string }) {
  const posts = useUserPosts(username);
  if (posts.isPending) return <PostSkeleton />;
  if (posts.isError && !posts.data) {
    return <ProfilePostsError onRetry={() => void posts.refetch()} />;
  }
  const items = pageItems(posts.data);
  if (items.length === 0 && !posts.hasNextPage)
    return (
      <section className={notice.notice}>
        <p>No posts yet</p>
      </section>
    );
  return (
    <>
      <PostCardList posts={items} />
      <MorePages query={posts} />
    </>
  );
}
