/** All the items of the pages loaded so far, in order. */
export function pageItems<T>(
  data: { pages: { items: T[] }[] } | undefined,
): T[] {
  return data?.pages.flatMap((page) => page.items) ?? [];
}
