import type { Post } from "@/api/post-schemas";
import type { PostInput, PostPatch } from "@/api/posts";
import type { PostFormValues } from "@/posts/post-form-schema";

const isBlank = (value: string) => value.trim() === "";

/** Body of a new post: notes only when something was typed. */
export function createBody(values: PostFormValues): PostInput {
  const { title, prompt, model, notes } = values;
  return isBlank(notes)
    ? { title, prompt, model }
    : { title, prompt, model, notes };
}

/** Only what the member changed. Empty = nothing to send. The API trims
 *  title and model, so spaces around them are no change; prompt and notes
 *  are kept as sent, so their spaces count. Blank notes clear them (""). */
export function editPatch(post: Post, values: PostFormValues): PostPatch {
  const patch: PostPatch = {};
  if (values.title.trim() !== post.title) patch.title = values.title;
  if (values.prompt !== post.prompt) patch.prompt = values.prompt;
  if (values.model.trim() !== post.model) patch.model = values.model;
  const notes = isBlank(values.notes) ? "" : values.notes;
  if (notes !== (post.notes ?? "")) patch.notes = notes;
  return patch;
}
