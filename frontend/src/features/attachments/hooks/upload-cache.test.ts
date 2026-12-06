import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { postKey } from "@/shared/hooks/query-keys";
import { makeAttachment } from "@/test/post-fixtures";
import type { WithAttachments } from "../lib/with-attachments";
import { recordUploaded } from "./upload-cache";

function clientWith(post: WithAttachments | undefined) {
  const queryClient = new QueryClient();
  if (post) queryClient.setQueryData(postKey(3), post);
  return queryClient;
}

describe("recordUploaded", () => {
  it("adds the file to the cached post and marks it stale", () => {
    const queryClient = clientWith({
      attachments: [makeAttachment({ id: 1 })],
    });
    recordUploaded(queryClient, 3, makeAttachment({ id: 2 }));
    const post = queryClient.getQueryData<WithAttachments>(postKey(3));
    expect(post?.attachments.map((a) => a.id)).toEqual([1, 2]);
    expect(queryClient.getQueryState(postKey(3))?.isInvalidated).toBe(true);
  });

  it("does not add the same file twice", () => {
    const queryClient = clientWith({
      attachments: [makeAttachment({ id: 1 })],
    });
    recordUploaded(queryClient, 3, makeAttachment({ id: 1 }));
    const post = queryClient.getQueryData<WithAttachments>(postKey(3));
    expect(post?.attachments).toHaveLength(1);
  });

  it("leaves an uncached post alone", () => {
    const queryClient = clientWith(undefined);
    recordUploaded(queryClient, 3, makeAttachment({ id: 1 }));
    expect(queryClient.getQueryData(postKey(3))).toBeUndefined();
  });
});
