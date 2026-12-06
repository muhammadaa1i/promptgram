import { useInfiniteQuery } from "@tanstack/react-query";
import { listUserPosts } from "../api/users";
import { userPostsKey } from "@/shared/hooks/query-keys";

export function useUserPosts(username: string) {
  return useInfiniteQuery({
    queryKey: userPostsKey(username),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      listUserPosts(username, pageParam, signal),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  });
}
