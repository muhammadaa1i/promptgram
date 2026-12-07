import { useInfiniteQuery } from "@tanstack/react-query";
import { listUserPosts } from "../api/users";
import { userPostsKey } from "@/shared/hooks/query-keys";
import { cursorPages } from "@/shared/lib/cursor-pages";

export function useUserPosts(username: string) {
  return useInfiniteQuery({
    queryKey: userPostsKey(username),
    ...cursorPages,
    queryFn: ({ pageParam, signal }) =>
      listUserPosts(username, pageParam, signal),
  });
}
