import { useMe } from "@/features/auth";

/** Is the logged-in member the one who wrote it? Names ignore case, as the
 *  API does. */
export function useIsAuthor(author: string): boolean {
  const me = useMe();
  const name = me.data?.username;
  return name !== undefined && name.toLowerCase() === author.toLowerCase();
}
