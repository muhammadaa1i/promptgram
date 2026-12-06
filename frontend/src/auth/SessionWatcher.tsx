import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { setUnauthorizedHandler } from "@/api/client";
import { loginPath } from "@/auth/login-path";
import { SESSION_ENDED_STATE } from "@/auth/session-ended";
import { meKey } from "@/hooks/query-keys";

/** Root layout. When the API says "not logged in" (cookie expired, logout in
 *  another tab) it marks the visitor and sends them to /login?next=. */
export function SessionWatcher() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (pathname === "/login" || pathname === "/register") return; // no loop
      queryClient.setQueryData(meKey, null);
      void navigate(loginPath(pathname + search), {
        replace: true,
        state: SESSION_ENDED_STATE,
      });
    });
    return () => setUnauthorizedHandler(null);
  }, [navigate, queryClient, pathname, search]);

  return <Outlet />;
}
