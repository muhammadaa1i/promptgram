import { useMutation, useQueryClient } from "@tanstack/react-query";
import { login } from "../api/auth";
import { meKey } from "@/shared/hooks/query-keys";

/** On success the member is put in ["me"]; VisitorsOnly then sends them to
 *  `next` (or the feed), so this hook does not navigate itself. */
export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: login,
    onSuccess: (user) => queryClient.setQueryData(meKey, user),
  });
}
