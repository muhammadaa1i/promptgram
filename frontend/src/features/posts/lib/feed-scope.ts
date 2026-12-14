/** Which feed is on screen: everyone's posts, or the members I follow. */
export type FeedScope = "all" | "following";

export const FOLLOWING_PARAM = "following";

/** The scope an address asks for (`/?feed=following`); anything else, or
 *  nothing, is everyone's posts. */
export function readFeedScope(param: string | null): FeedScope {
  return param === FOLLOWING_PARAM ? "following" : "all";
}
