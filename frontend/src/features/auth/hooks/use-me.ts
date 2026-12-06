import { useQuery } from "@tanstack/react-query";
import { fetchMe } from "../api/auth";
import { meKey } from "@/shared/hooks/query-keys";

/** data: the member, or null for a visitor. Errors are real failures
 *  (offline, 5xx) and must never be read as "logged out". */
export function useMe() {
  return useQuery({
    queryKey: meKey,
    queryFn: fetchMe,
    // A session only ends by logout or a 401, and both update this key.
    staleTime: Infinity,
  });
}
