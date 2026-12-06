import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { meKey } from "@/shared/hooks/query-keys";

/** Back or Forward can bring a page back from the browser's back/forward
 *  cache exactly as it was left, with the old session in memory (after
 *  Logout, the old header and posts). `pageshow` with `persisted` says so:
 *  ask the API who is logged in, and the guards do the rest. */
export function useRefreshOnRestore() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      void queryClient.invalidateQueries({ queryKey: meKey });
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [queryClient]);
}
