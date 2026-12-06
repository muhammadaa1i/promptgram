import { useQueryClient } from "@tanstack/react-query";
import { Navigate, Outlet, useLocation } from "react-router";
import { loggedOutKey } from "../lib/logged-out";
import { loginPath } from "../lib/login-path";
import { SESSION_ENDED_STATE, sessionEndedKey } from "../lib/session-ended";
import { ErrorState } from "@/shared/components/ErrorState";
import { PageSpinner } from "@/shared/components/PageSpinner";
import { useMe } from "../hooks/use-me";

/** Members only. A visitor goes to /login and comes back after login;
 *  after a deliberate logout there is nothing to come back to. */
export function RequireMember() {
  const me = useMe();
  const { pathname, search } = useLocation();
  const queryClient = useQueryClient();

  if (me.isPending) return <PageSpinner />;
  if (me.isError) return <ErrorState onRetry={() => void me.refetch()} />;
  if (me.data === null) {
    const ended = queryClient.getQueryData(sessionEndedKey) === true;
    const left = queryClient.getQueryData(loggedOutKey) === true;
    if (left && !ended) return <Navigate to="/login" replace />;
    return (
      <Navigate
        to={loginPath(pathname + search)}
        replace
        state={ended ? SESSION_ENDED_STATE : undefined}
      />
    );
  }
  return <Outlet />;
}
