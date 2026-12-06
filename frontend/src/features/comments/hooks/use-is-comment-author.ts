import { useMe } from "@/features/auth";

/** Did the logged-in member write it? Names ignore case, as the API does. */
export function useIsCommentAuthor(author: string): boolean {
  const me = useMe();
  const name = me.data?.username;
  return name !== undefined && name.toLowerCase() === author.toLowerCase();
}
