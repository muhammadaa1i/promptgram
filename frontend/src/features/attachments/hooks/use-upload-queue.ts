import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { uploadAttachment } from "../api/attachments";
import { splitPicked } from "../lib/pick-files";
import { queueReducer } from "../lib/queue-reducer";
import { freeSlots, nextQueued } from "../lib/queue-select";
import { sendUpload } from "../lib/send-upload";
import type { UploadBlock, UploadItem } from "../lib/upload-types";
import { recordUploaded } from "./upload-cache";
import { useUploadControllers } from "./upload-controllers";

/** The files picked for one post, sent one at a time. `postId` is null while
 *  the post is not made yet: files wait, and go once it is set. `onPost` is
 *  how many files the post has already. A 403 or 404 on a file stops everything and
 *  shows in `blocked`. */
export function useUploadQueue(postId: number | null, onPost: number) {
  const queryClient = useQueryClient();
  const [items, dispatch] = useReducer(queueReducer, []);
  const [rejected, setRejected] = useState<string[]>([]);
  const [blocked, setBlocked] = useState<UploadBlock | null>(null);
  const controllers = useUploadControllers();
  const lastKey = useRef(0);

  async function send(item: UploadItem, id: number) {
    const signal = controllers.begin(item.key);
    dispatch({ type: "start", key: item.key });
    const { action, block } = await sendUpload(
      item.key,
      item.file,
      (file, abort) => uploadAttachment(id, file, abort),
      signal,
    );
    controllers.finish(item.key);
    if (action.type === "done") {
      recordUploaded(queryClient, id, action.attachment);
    }
    dispatch(action);
    if (block) setBlocked(block);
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
    cancel: controllers.cancel,
    retry: (key: number) => dispatch({ type: "retry", key }),
    remove: (key: number) => {
      setRejected([]);
      dispatch({ type: "remove", key });
    },
  };
}
