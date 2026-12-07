import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import type { Post } from "../api/post-schemas";
import { usePostSubmit } from "./use-post-submit";
import { useUpdatePost } from "./use-update-post";
import { editPatch } from "../lib/post-patch";
import { postFormSchema } from "../lib/post-form-schema";
import type { PostFormValues } from "../lib/post-form-schema";

/** `post` is what the form starts from. Later refetches do not move it:
 *  the patch is measured against what the member was looking at. */
export function useEditPostForm(post: Post) {
  const navigate = useNavigate();
  const [base] = useState(post);
  const update = useUpdatePost(base.id);
  const form = useForm<PostFormValues>({
    resolver: zodResolver(postFormSchema),
    defaultValues: {
      title: base.title,
      prompt: base.prompt,
      model: base.model ?? "",
      description: base.description ?? "",
    },
  });
  const state = usePostSubmit(form, async (values) => {
    const patch = editPatch(base, values);
    if (Object.keys(patch).length === 0) return "nothing";
    await update.mutateAsync(patch);
    await navigate(`/posts/${base.id}`, { replace: true });
    return "sent";
  });
  return { form, ...state };
}
