import { useParams } from "react-router";
import { ApiError } from "@/shared/api/errors";
import { ErrorState } from "@/shared/components/ErrorState";
import { NotFoundState } from "@/shared/components/NotFoundState";
import { ProfileSkeleton } from "../components/ProfileSkeleton";
import { ProfileView } from "../components/ProfileView";
import { useProfile } from "../hooks/use-profile";
import { NotFoundPage } from "@/shared/components/NotFoundPage";
import { parseUsername } from "@/shared/lib/route-params";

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
