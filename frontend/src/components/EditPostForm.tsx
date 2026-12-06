import type { Post } from "@/api/post-schemas";
import { ForbiddenState } from "@/components/ForbiddenState";
import { NotFoundState } from "@/components/NotFoundState";
import { PostForm } from "@/components/PostForm";
import { useEditPostForm } from "@/hooks/use-edit-post-form";

/** The edit form of a post that is the member's own. If the save finds out
 *  it is not (403) or no longer there (404), the form gives way to that. */
export function EditPostForm({ post }: { post: Post }) {
  const { form, submit, error, busy, waiting, blocked } = useEditPostForm(post);
  if (blocked === "forbidden") return <ForbiddenState postId={post.id} />;
  if (blocked === "gone") return <NotFoundState what="post" />;
  return (
    <main>
      <h1>Edit post</h1>
      <PostForm
        form={form}
        submit={submit}
        error={error}
        busy={busy}
        waiting={waiting}
        submitLabel="Save changes"
        busyLabel="Saving…"
        cancelTo={`/posts/${post.id}`}
      />
    </main>
  );
}
