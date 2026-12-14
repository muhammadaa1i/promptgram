// Query keys of docs/frontend.md, section 4. Usernames are lower-cased: the
// API ignores case, so /u/ANNA and /u/anna share one cache entry.
export const meKey = ["me"] as const;
export const feedKey = ["feed"] as const;
export const followingFeedKey = ["feed", "following"] as const;
export const postKey = (id: number) => ["post", id] as const;
export const userKey = (username: string) =>
  ["user", username.toLowerCase()] as const;
export const userPostsKey = (username: string) =>
  ["user", username.toLowerCase(), "posts"] as const;
export const commentsKey = (postId: number) => ["comments", postId] as const;
export const savedKey = ["bookmarks"] as const;
