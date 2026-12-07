import { useQuery } from "@tanstack/react-query";
import { getPost } from "../api/posts";
import { postKey } from "@/shared/hooks/query-keys";

export function usePost(id: number) {
  return useQuery({
    queryKey: postKey(id),
    queryFn: ({ signal }) => getPost(id, signal),
  });
}
