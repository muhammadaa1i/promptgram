import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { useCreatePost } from "./use-create-post";
import { usePostSubmit } from "./use-post-submit";
import { useUploadQueue } from "@/features/attachments";
import { createBody } from "../lib/post-patch";
import { postFormSchema } from "../lib/post-form-schema";
import type { PostFormValues } from "../lib/post-form-schema";

const EMPTY: PostFormValues = {
  title: "",
  prompt: "",
  model: "",
  description: "",
};

/** The new-post screen. Files picked before Publish wait in the upload queue;
 *  once the post exists (`postId`) they go one by one. With no file, or when
 *  every file is done, the member lands on the post. */
export function useNewPostForm() {
  const navigate = useNavigate();
  const create = useCreatePost();
  const [postId, setPostId] = useState<number | null>(null);
  const uploads = useUploadQueue(postId, 0);
  const form = useForm<PostFormValues>({
    resolver: zodResolver(postFormSchema),
    defaultValues: EMPTY,
  });
  const state = usePostSubmit(form, async (values) => {
    const post = await create.mutateAsync(createBody(values));
    if (uploads.items.length > 0) {
      setPostId(post.id);
      return "sent";
    }
    await navigate(`/posts/${post.id}`, { replace: true });
    return "sent";
  });

  const allDone = uploads.items.every((i) => i.state.status === "done");
  useEffect(() => {
    if (postId !== null && allDone) {
      void navigate(`/posts/${postId}`, { replace: true });
    }
  }, [postId, allDone, navigate]);

  return { form, ...state, postId, uploads };
}
