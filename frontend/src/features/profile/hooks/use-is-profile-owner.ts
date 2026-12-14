import { useMe } from "@/features/auth";

/** Is this the logged-in member's own profile? Names ignore case. */
export function useIsProfileOwner(username: string): boolean {
  const name = useMe().data?.username;
  return name !== undefined && name.toLowerCase() === username.toLowerCase();
}
