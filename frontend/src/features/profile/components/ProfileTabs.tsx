import { useState } from "react";
import { useIsProfileOwner } from "../hooks/use-is-profile-owner";
import { ProfilePosts } from "./ProfilePosts";
import { ProfileSaved } from "./ProfileSaved";

type Tab = "posts" | "saved";

/** The posts of a member. On the member's own profile there is a second
 *  tab with the posts they saved; nobody else sees it. */
export function ProfileTabs({ username }: { username: string }) {
  const owner = useIsProfileOwner(username);
  const [tab, setTab] = useState<Tab>("posts");
  if (!owner) return <ProfilePosts username={username} />;
  return (
    <>
      <div role="tablist" aria-label="Profile">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "posts"}
          onClick={() => setTab("posts")}
        >
          Posts
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "saved"}
          onClick={() => setTab("saved")}
        >
          Saved
        </button>
      </div>
      <div role="tabpanel">
        {tab === "saved" ? (
          <ProfileSaved />
        ) : (
          <ProfilePosts username={username} />
        )}
      </div>
    </>
  );
}
