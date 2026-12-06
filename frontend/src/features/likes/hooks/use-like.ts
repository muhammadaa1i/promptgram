import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { ApiError } from "@/shared/api/errors";
import { postKey } from "@/shared/hooks/query-keys";
import {
  cancelPostQueries,
  markPostListsStale,
  patchPost,
} from "@/shared/lib/post-cache";
import { deleteLike, putLike } from "../api/likes";
import { likeMessage } from "../lib/like-message";

interface LikeInput {
  /** What the click asks for: true = like, false = take it back. */
  next: boolean;
  /** What the button showed when it was clicked, put back on failure. */
  before: { liked: boolean; count: number };
}

interface PostLike {
  id: number;
  liked: boolean;
  count: number;
}

/** Optimistic like / unlike of one post (docs section 6). */
export function useLike({ id, liked, count }: PostLike) {
  const queryClient = useQueryClient();
  const sending = useRef(false);
  const [message, setMessage] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: ({ next }: LikeInput) => (next ? putLike(id) : deleteLike(id)),
    onMutate: async ({ next, before }: LikeInput) => {
      await cancelPostQueries(queryClient, id);
      patchPost(queryClient, id, {
        liked_by_me: next,
        like_count: Math.max(0, before.count + (next ? 1 : -1)),
      });
    },
    onSuccess: (answer) => {
      patchPost(queryClient, id, {
        liked_by_me: answer.liked,
        like_count: answer.like_count,
      });
    },
    onError: (error, { before }) => {
      // Only the two like fields go back: a comment that arrived meanwhile
      // keeps its count.
      patchPost(queryClient, id, {
        liked_by_me: before.liked,
        like_count: before.count,
      });
      setMessage(likeMessage(error));
      if (error instanceof ApiError && error.status === 404) {
        void queryClient.invalidateQueries({ queryKey: postKey(id) });
        void markPostListsStale(queryClient);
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
    mutation.mutate({ next: !liked, before: { liked, count } });
  }

  return { toggle, busy: mutation.isPending, message };
}
