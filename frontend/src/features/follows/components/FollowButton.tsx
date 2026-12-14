import { useMe } from "@/features/auth";
import { FollowToggle } from "./FollowToggle";

interface FollowButtonProps {
  username: string;
  followed_by_me: boolean;
  follower_count: number;
}

/** Follow or unfollow a member. Not shown on your own profile. The count
 *  itself is shown by the profile, which changes with the cache. */
export function FollowButton(props: FollowButtonProps) {
  const me = useMe();
  const mine = me.data?.username.toLowerCase();
  if (mine === undefined || mine === props.username.toLowerCase()) {
    return null;
  }
  return <FollowToggle {...props} />;
}
