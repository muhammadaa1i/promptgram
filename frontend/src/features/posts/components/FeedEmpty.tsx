import type { FeedScope } from "../lib/feed-scope";
import { EmptyFeed } from "./EmptyFeed";
import { EmptyFollowingFeed } from "./EmptyFollowingFeed";

export function FeedEmpty({ scope }: { scope: FeedScope }) {
  return scope === "following" ? <EmptyFollowingFeed /> : <EmptyFeed />;
}
