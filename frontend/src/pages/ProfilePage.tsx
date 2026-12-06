import { useParams } from "react-router";
import { ApiError } from "@/api/errors";
import { ErrorState } from "@/components/ErrorState";
import { NotFoundState } from "@/components/NotFoundState";
import { ProfileSkeleton } from "@/components/ProfileSkeleton";
import { ProfileView } from "@/components/ProfileView";
import { useProfile } from "@/hooks/use-profile";
import { NotFoundPage } from "@/components/NotFoundPage";
import { parseUsername } from "@/lib/route-params";

export function ProfilePage() {
  const username = parseUsername(useParams()["username"]);
  if (username === null) return <NotFoundPage />;
  return <LoadedProfile username={username} />;
}

function LoadedProfile({ username }: { username: string }) {
  const profile = useProfile(username);
  if (profile.data) return <ProfileView profile={profile.data} />;
  if (profile.isError) {
    const gone =
      profile.error instanceof ApiError && profile.error.status === 404;
    if (gone) return <NotFoundState what="user" />;
    return <ErrorState onRetry={() => void profile.refetch()} />;
  }
  return <ProfileSkeleton />;
}
