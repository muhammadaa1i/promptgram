import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Outlet } from "react-router";
import { setUnauthorizedHandler } from "@/shared/api/client";
import { sessionEndedKey } from "../lib/session-ended";
import { meKey } from "@/shared/hooks/query-keys";
import { useRefreshOnRestore } from "../hooks/use-refresh-on-restore";

/** Root layout. When the API says "not logged in" (cookie expired, logout in
 *  another tab) it marks the session as ended and the visitor as such;
 *  RequireMember then does the one redirect to /login?next=. */
export function SessionWatcher() {
  const queryClient = useQueryClient();
  useRefreshOnRestore();

  useEffect(() => {
    setUnauthorizedHandler(() => {
      queryClient.setQueryData(sessionEndedKey, true);
      queryClient.setQueryData(meKey, null);
    });
    return () => setUnauthorizedHandler(null);
  }, [queryClient]);

  return <Outlet />;
}
