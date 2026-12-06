import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { logout } from "../api/auth";
import { loggedOutKey } from "../lib/logged-out";
import { meKey } from "@/shared/hooks/query-keys";

const KEPT_KEYS: readonly string[] = [meKey[0], loggedOutKey[0]];

/** Logout forgets everything the old member saw. Only ["me"] (now "visitor")
 *  and the logged-out flag stay; RequireMember then sends them to /login.
 *  On failure nothing changes: still logged in, try again. One request at a
 *  time (after success the button is gone, so the lock stays). */
export function useLogout() {
  const queryClient = useQueryClient();
  const busy = useRef(false);
  const mutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.removeQueries({
        predicate: (query) => !KEPT_KEYS.includes(String(query.queryKey[0])),
      });
      queryClient.setQueryData(loggedOutKey, true);
      queryClient.setQueryData(meKey, null);
    },
    onError: () => {
      busy.current = false;
    },
  });
  return {
    run: () => {
      if (busy.current) return;
      busy.current = true;
      mutation.mutate();
    },
    isPending: mutation.isPending,
    isError: mutation.isError,
  };
}
