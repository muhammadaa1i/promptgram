import { Navigate, Outlet, useSearchParams } from "react-router";
import { safeNext } from "../lib/safe-next";
import { ErrorState } from "@/shared/components/ErrorState";
import { PageSpinner } from "@/shared/components/PageSpinner";
import { useMe } from "../hooks/use-me";

interface VisitorsOnlyProps {
  /** Register always lands on the feed, whatever `next` says. */
  ignoreNext?: boolean;
}

/** /login and /register: a member who opens them is sent on. */
export function VisitorsOnly({ ignoreNext = false }: VisitorsOnlyProps) {
  const me = useMe();
  const [params] = useSearchParams();

  if (me.isPending) return <PageSpinner />;
  if (me.isError) return <ErrorState onRetry={() => void me.refetch()} />;
  if (me.data !== null) {
    const to = ignoreNext ? "/" : safeNext(params.get("next"));
    return <Navigate to={to} replace />;
  }
  return <Outlet />;
}
