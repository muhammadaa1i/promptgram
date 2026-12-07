import type { Post } from "../api/post-schemas";
import type { PostInput, PostPatch } from "../api/posts";
import type { PostFormValues } from "./post-form-schema";

const isBlank = (value: string) => value.trim() === "";

/** Body of a new post: model and description only when typed. */
export function createBody(values: PostFormValues): PostInput {
  const { title, prompt, model, description } = values;
  return {
    title,
    prompt,
    ...(isBlank(model) ? {} : { model }),
    ...(isBlank(description) ? {} : { description }),
  };
}

/** Only what the member changed. Empty = nothing to send. The API trims
 *  title and model, so spaces around them are no change; prompt and description
 *  are kept as sent, so their spaces count. Blank description clear them (""). */
export function editPatch(post: Post, values: PostFormValues): PostPatch {
  const patch: PostPatch = {};
  if (values.title.trim() !== post.title) patch.title = values.title;
  if (values.prompt !== post.prompt) patch.prompt = values.prompt;
  if (values.model.trim() !== (post.model ?? "")) patch.model = values.model;
  const description = isBlank(values.description) ? "" : values.description;
  if (description !== (post.description ?? "")) patch.description = description;
  return patch;
}
