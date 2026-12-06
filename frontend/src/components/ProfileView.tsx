import type { Profile } from "@/api/profile-schema";
import { ProfileHeader } from "@/components/ProfileHeader";
import { ProfilePosts } from "@/components/ProfilePosts";

export function ProfileView({ profile }: { profile: Profile }) {
  return (
    <main>
      <ProfileHeader profile={profile} />
      <ProfilePosts username={profile.username} />
    </main>
  );
}
