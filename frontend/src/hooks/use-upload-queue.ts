import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { uploadAttachment } from "@/api/attachments";
import { isAbort } from "@/shared/api/errors";
import type { Attachment } from "@/api/attachment-schema";
import type { WithAttachments } from "@/attachments/with-attachments";
import { splitPicked } from "@/attachments/pick-files";
import { toUploadError } from "@/attachments/to-upload-error";
import {
  freeSlots,
  nextQueued,
  queueReducer,
} from "@/attachments/upload-queue";
import type { UploadItem } from "@/attachments/upload-queue";
import { postKey } from "@/shared/hooks/query-keys";

export type UploadBlock = "forbidden" | "gone";

/** The files picked for one post, sent one at a time. `postId` is null while
 *  the post is not made yet: files wait, and go once it is set. `onPost` is
 *  how many files the post has already. A 403 or 404 on a file stops everything and
 *  shows in `blocked`. */
export function useUploadQueue(postId: number | null, onPost: number) {
  const queryClient = useQueryClient();
  const [items, dispatch] = useReducer(queueReducer, []);
  const [rejected, setRejected] = useState<string[]>([]);
  const [blocked, setBlocked] = useState<UploadBlock | null>(null);
  const aborts = useRef(new Map<number, AbortController>());
  const lastKey = useRef(0);

  useEffect(() => {
    const running = aborts.current;
    return () => running.forEach((controller) => controller.abort());
  }, []);

  function onUploaded(id: number, attachment: Attachment) {
    queryClient.setQueryData<WithAttachments>(postKey(id), (post) =>
      post && !post.attachments.some((a) => a.id === attachment.id)
        ? { ...post, attachments: [...post.attachments, attachment] }
        : post,
    );
    void queryClient.invalidateQueries({ queryKey: postKey(id) });
  }

  async function send(item: UploadItem, id: number) {
    const controller = new AbortController();
    aborts.current.set(item.key, controller);
    dispatch({ type: "start", key: item.key });
    try {
      const attachment = await uploadAttachment(
        id,
        item.file,
        controller.signal,
      );
      onUploaded(id, attachment);
      dispatch({ type: "done", key: item.key, attachment });
    } catch (err) {
      if (isAbort(err, controller.signal)) {
        dispatch({
          type: "fail",
          key: item.key,
          message: "Cancelled.",
          retryAfter: null,
        });
      } else {
        const failure = toUploadError(err);
        dispatch({ type: "fail", key: item.key, ...failure });
        if (failure.fatal) setBlocked(failure.fatal);
      }
    } finally {
      aborts.current.delete(item.key);
    }
  }

  const next = blocked || postId === null ? null : nextQueued(items);
  const nextKey = next?.key;
  useEffect(() => {
    if (nextKey === undefined) return;
    const item = items.find((candidate) => candidate.key === nextKey);
    // starting a request is the sync with the network: `send` marks the file
    // as uploading at once, so one head of the queue starts one request
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (item && postId !== null) void send(item, postId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextKey]);

  const free = freeSlots(onPost, items);
  const addFiles = useCallback(
    (files: File[]) => {
      const picked = splitPicked(files, free);
      setRejected(picked.rejected);
      const added = picked.accepted.map((file) => {
        lastKey.current += 1;
        return {
          key: lastKey.current,
          file,
          state: { status: "queued" },
        } as const;
      });
      if (added.length > 0) dispatch({ type: "add", items: [...added] });
    },
    [free],
  );

  return {
    items,
    rejected,
    blocked,
    free,
    addFiles,
    cancel: (key: number) => aborts.current.get(key)?.abort(),
    retry: (key: number) => dispatch({ type: "retry", key }),
    remove: (key: number) => {
      setRejected([]);
      dispatch({ type: "remove", key });
    },
  };
}
