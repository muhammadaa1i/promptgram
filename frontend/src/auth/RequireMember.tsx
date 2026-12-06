import { Navigate, Outlet, useLocation } from "react-router";
import { loginPath } from "@/auth/login-path";
import { ErrorState } from "@/components/ErrorState";
import { PageSpinner } from "@/components/PageSpinner";
import { useMe } from "@/hooks/use-me";

/** Members only. A visitor goes to /login and comes back after login. */
export function RequireMember() {
  const me = useMe();
  const { pathname, search } = useLocation();

  if (me.isPending) return <PageSpinner />;
  if (me.isError) return <ErrorState onRetry={() => void me.refetch()} />;
  if (me.data === null) {
    return <Navigate to={loginPath(pathname + search)} replace />;
  }
  return <Outlet />;
}
