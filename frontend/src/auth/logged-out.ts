/** Cache flag: the member chose to log out. RequireMember reads it, so it
 *  stays the one redirect and sends them to a plain /login (no ?next=).
 *  The login page spends the flag (useForgetLogout). */
export const loggedOutKey = ["logged-out"] as const;
