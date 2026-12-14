import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { ApiError } from "@/shared/api/errors";
import { postKey, savedKey } from "@/shared/hooks/query-keys";
import {
  cancelPostQueries,
  markPostListsStale,
  patchPost,
} from "@/shared/lib/post-cache";
import { deleteBookmark, putBookmark } from "../api/bookmarks";
import { bookmarkMessage } from "../lib/bookmark-message";

interface BookmarkInput {
  /** What the click asks for: true = save, false = take it out. */
  next: boolean;
  /** What the button showed when it was clicked, put back on failure. */
  before: boolean;
}

/** Optimistic save / unsave of one post (same steps as a like, docs
 *  section 6). The member's saved list is read again on its next visit. */
export function useBookmark(id: number, saved: boolean) {
  const queryClient = useQueryClient();
  const sending = useRef(false);
  const [message, setMessage] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: ({ next }: BookmarkInput) =>
      next ? putBookmark(id) : deleteBookmark(id),
    onMutate: async ({ next }: BookmarkInput) => {
      await cancelPostQueries(queryClient, id);
      patchPost(queryClient, id, { bookmarked_by_me: next });
    },
    onSuccess: (answer) => {
      patchPost(queryClient, id, { bookmarked_by_me: answer.bookmarked });
      void queryClient.invalidateQueries({
        queryKey: savedKey,
        refetchType: "none",
      });
    },
    onError: (error, { before }) => {
      patchPost(queryClient, id, { bookmarked_by_me: before });
      setMessage(bookmarkMessage(error));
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
    mutation.mutate({ next: !saved, before: saved });
  }

  return { toggle, busy: mutation.isPending, message };
}
