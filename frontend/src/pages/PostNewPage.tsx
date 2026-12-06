import { AttachmentPicker } from "@/components/AttachmentPicker";
import { ForbiddenState } from "@/components/ForbiddenState";
import { NotFoundState } from "@/shared/components/NotFoundState";
import { PostForm } from "@/components/PostForm";
import { PostedStep } from "@/components/PostedStep";
import { RejectedFiles } from "@/components/RejectedFiles";
import { UploadList } from "@/components/UploadList";
import { useNewPostForm } from "@/hooks/use-new-post-form";

export function PostNewPage() {
  const { form, submit, error, busy, waiting, postId, uploads } =
    useNewPostForm();
  if (postId !== null) {
    if (uploads.blocked === "forbidden") {
      return <ForbiddenState postId={postId} />;
    }
    if (uploads.blocked === "gone") return <NotFoundState what="post" />;
    return <PostedStep postId={postId} uploads={uploads} />;
  }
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
      <AttachmentPicker free={uploads.free} onPick={uploads.addFiles} />
      <RejectedFiles lines={uploads.rejected} />
      <UploadList
        items={uploads.items}
        onCancel={uploads.cancel}
        onRetry={uploads.retry}
        onRemove={uploads.remove}
      />
    </main>
  );
}
