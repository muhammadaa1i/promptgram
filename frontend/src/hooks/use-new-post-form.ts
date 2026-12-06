import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { useCreatePost } from "@/hooks/use-create-post";
import { usePostSubmit } from "@/hooks/use-post-submit";
import { createBody } from "@/posts/post-patch";
import { postFormSchema } from "@/posts/post-form-schema";
import type { PostFormValues } from "@/posts/post-form-schema";

const EMPTY: PostFormValues = { title: "", prompt: "", model: "", notes: "" };

export function useNewPostForm() {
  const navigate = useNavigate();
  const create = useCreatePost();
  const form = useForm<PostFormValues>({
    resolver: zodResolver(postFormSchema),
    defaultValues: EMPTY,
  });
  const state = usePostSubmit(form, async (values) => {
    const post = await create.mutateAsync(createBody(values));
    await navigate(`/posts/${post.id}`, { replace: true });
    return "sent";
  });
  return { form, ...state };
}
