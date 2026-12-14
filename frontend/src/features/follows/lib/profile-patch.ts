function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** A cached profile with its follow fields changed; anything that does
 *  not look like a profile is returned as it was. */
export function withFollow(
  profile: unknown,
  followed: boolean,
  followers: number,
): unknown {
  if (!isRecord(profile) || typeof profile.follower_count !== "number") {
    return profile;
  }
  return {
    ...profile,
    followed_by_me: followed,
    follower_count: Math.max(0, followers),
  };
}
