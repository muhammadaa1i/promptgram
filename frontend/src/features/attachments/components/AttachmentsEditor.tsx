import type { Attachment } from "../api/attachment-schema";
import { AttachmentPicker } from "./AttachmentPicker";
import { PostAttachments } from "./PostAttachments";
import { RejectedFiles } from "./RejectedFiles";
import { UploadList } from "./UploadList";
import type { useUploadQueue } from "../hooks/use-upload-queue";

interface AttachmentsEditorProps {
  attachments: Attachment[];
  uploads: ReturnType<typeof useUploadQueue>;
}

/** The files of a post on the edit page: delete the old, pick new ones. */
export function AttachmentsEditor({
  attachments,
  uploads,
}: AttachmentsEditorProps) {
  return (
    <>
      <PostAttachments attachments={attachments} canDelete />
      <AttachmentPicker free={uploads.free} onPick={uploads.addFiles} />
      <RejectedFiles lines={uploads.rejected} />
      <UploadList
        items={uploads.items}
        onCancel={uploads.cancel}
        onRetry={uploads.retry}
        onRemove={uploads.remove}
      />
    </>
  );
}
