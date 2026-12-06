import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { loggedOutKey } from "../lib/logged-out";

/** The login page calls this: once the member has landed on /login after a
 *  logout, the flag is spent, so the next visitor URL gets its ?next=. */
export function useForgetLogout() {
  const queryClient = useQueryClient();
  useEffect(() => {
    queryClient.removeQueries({ queryKey: loggedOutKey });
  }, [queryClient]);
}
