import { useQuery } from "@tanstack/react-query";
import { getProfile } from "../api/users";
import { userKey } from "@/shared/hooks/query-keys";

export function useProfile(username: string) {
  return useQuery({
    queryKey: userKey(username),
    queryFn: ({ signal }) => getProfile(username, signal),
  });
}
