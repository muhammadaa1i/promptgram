import { Link } from "react-router";
import { RejectedFiles } from "@/components/RejectedFiles";
import { UploadList } from "@/components/UploadList";
import type { useUploadQueue } from "@/hooks/use-upload-queue";

interface PostedStepProps {
  postId: number;
  uploads: ReturnType<typeof useUploadQueue>;
}

/** The post is made; its files are still going. If one fails it can be
 *  retried here, or added later on the edit page. No second post is made. */
export function PostedStep({ postId, uploads }: PostedStepProps) {
  const failed = uploads.items.some((i) => i.state.status === "failed");
  return (
    <main>
      <h1>Post created</h1>
      <p>
        {failed
          ? "Some files were not uploaded. Retry them, or add them later by editing the post."
          : "Uploading your files…"}
      </p>
      <RejectedFiles lines={uploads.rejected} />
      <UploadList
        items={uploads.items}
        onCancel={uploads.cancel}
        onRetry={uploads.retry}
        onRemove={uploads.remove}
      />
      <p>
        <Link to={`/posts/${postId}`}>View post</Link>{" "}
        <Link to={`/posts/${postId}/edit`}>Edit post</Link>
      </p>
    </main>
  );
}
