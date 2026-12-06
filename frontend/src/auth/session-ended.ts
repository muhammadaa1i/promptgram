/** Router state set when a 401 sent the member to /login mid-session;
 *  the login page shows a one-line notice for it. */
export const SESSION_ENDED_STATE = { sessionEnded: true } as const;

export function isSessionEnded(state: unknown): boolean {
  return (
    typeof state === "object" &&
    state !== null &&
    "sessionEnded" in state &&
    state.sessionEnded === true
  );
}
