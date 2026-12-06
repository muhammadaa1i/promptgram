import { PostForm } from "@/components/PostForm";
import { useNewPostForm } from "@/hooks/use-new-post-form";

export function PostNewPage() {
  const { form, submit, error, busy, waiting } = useNewPostForm();
  return (
    <main>
      <h1>New post</h1>
      <PostForm
        form={form}
        submit={submit}
        error={error}
        busy={busy}
        waiting={waiting}
        submitLabel="Publish"
        busyLabel="Publishing…"
        cancelTo="/"
      />
    </main>
  );
}
