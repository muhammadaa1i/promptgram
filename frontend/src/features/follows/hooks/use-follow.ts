import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { ApiError } from "@/shared/api/errors";
import { followingFeedKey, userKey } from "@/shared/hooks/query-keys";
import { deleteFollow, putFollow } from "../api/follows";
import { followMessage } from "../lib/follow-message";
import { withFollow } from "../lib/profile-patch";

interface FollowInput {
  /** What the click asks for: true = follow, false = stop. */
  next: boolean;
  /** What the button showed when it was clicked, put back on failure. */
  before: { followed: boolean; count: number };
}

interface MemberFollow {
  username: string;
  followed: boolean;
  count: number;
}

/** Optimistic follow / unfollow of one member (docs section 6). The
 *  profile in the cache flips at once; the answer then sets the truth. */
export function useFollow({ username, followed, count }: MemberFollow) {
  const queryClient = useQueryClient();
  const sending = useRef(false);
  const [message, setMessage] = useState<string | null>(null);
  const key = userKey(username);

  const patch = (isFollowed: boolean, followers: number) =>
    queryClient.setQueryData(key, (old: unknown) =>
      withFollow(old, isFollowed, followers),
    );

  const mutation = useMutation({
    mutationFn: ({ next }: FollowInput) =>
      next ? putFollow(username) : deleteFollow(username),
    onMutate: async ({ next, before }: FollowInput) => {
      await queryClient.cancelQueries({ queryKey: key, exact: true });
      patch(next, before.count + (next ? 1 : -1));
    },
    onSuccess: (answer) => {
      patch(answer.following, answer.follower_count);
      // whose posts the Following feed shows has changed
      void queryClient.invalidateQueries({
        queryKey: followingFeedKey,
        refetchType: "none",
      });
    },
    onError: (error, { before }) => {
      patch(before.followed, before.count);
      setMessage(followMessage(error));
      if (error instanceof ApiError && error.status === 404) {
        void queryClient.invalidateQueries({ queryKey: key, exact: true });
      }
    },
    onSettled: () => {
      sending.current = false;
    },
  });

  function toggle() {
    if (sending.current) return;
    sending.current = true;
    setMessage(null);
    mutation.mutate({ next: !followed, before: { followed, count } });
  }

  return { toggle, busy: mutation.isPending, message };
}
