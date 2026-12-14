import type { Profile } from "../api/profile-schema";
import { ProfileHeader } from "./ProfileHeader";
import { ProfileTabs } from "./ProfileTabs";

export function ProfileView({ profile }: { profile: Profile }) {
  return (
    <main>
      <ProfileHeader profile={profile} />
      <ProfileTabs username={profile.username} />
    </main>
  );
}
