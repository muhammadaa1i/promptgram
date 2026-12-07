import type { Profile } from "../api/profile-schema";
import { formatDate } from "@/shared/lib/format-date";
import styles from "./ProfileHeader.module.css";

/** "1 post", "0 posts", "3 posts". */
function countLabel(count: number): string {
  return count === 1 ? "1 post" : `${count} posts`;
}

/** Name, join date and post count of a member. The name is shown as the
 *  API spells it, not as typed in the URL. */
export function ProfileHeader({ profile }: { profile: Profile }) {
  return (
    <header className={styles.header}>
      <h1>{profile.username}</h1>
      <p>Member since {formatDate(profile.created_at)}</p>
      <p>{countLabel(profile.post_count)}</p>
    </header>
  );
}
