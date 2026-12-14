import { FollowButton } from "@/features/follows";
import type { Profile } from "../api/profile-schema";
import { formatDate } from "@/shared/lib/format-date";
import styles from "./ProfileHeader.module.css";

/** "1 post", "0 posts", "3 posts". */
function countLabel(count: number): string {
  return count === 1 ? "1 post" : `${count} posts`;
}

/** "1 follower", "0 followers", "3 followers". */
function followersLabel(count: number): string {
  return count === 1 ? "1 follower" : `${count} followers`;
}

function followLine(profile: Profile): string {
  const followers = followersLabel(profile.follower_count);
  return `${followers} · ${profile.following_count} following`;
}

/** Name, join date, post and follow counts of a member, and the Follow
 *  button. The name is shown as the API spells it, not as typed in the URL. */
export function ProfileHeader({ profile }: { profile: Profile }) {
  return (
    <header className={styles.header}>
      <h1>{profile.username}</h1>
      <p>Member since {formatDate(profile.created_at)}</p>
      <p>{countLabel(profile.post_count)}</p>
      <p>{followLine(profile)}</p>
      <FollowButton
        username={profile.username}
        followed_by_me={profile.followed_by_me}
        follower_count={profile.follower_count}
      />
    </header>
  );
}
