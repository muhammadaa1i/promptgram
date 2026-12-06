import { useMutation, useQueryClient } from "@tanstack/react-query";
import { register } from "../api/auth";
import { meKey } from "@/shared/hooks/query-keys";

/** Registering logs in. VisitorsOnly then sends the new member to the feed. */
export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: register,
    onSuccess: (user) => queryClient.setQueryData(meKey, user),
  });
}
