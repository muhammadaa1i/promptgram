interface UploadSendingProps {
  name: string;
  onCancel: () => void;
}

export function UploadSending({ name, onCancel }: UploadSendingProps) {
  return (
    <>
      <progress aria-label={`Uploading ${name}`}>Uploading</progress>
      <button type="button" aria-label={`Cancel ${name}`} onClick={onCancel}>
        Cancel
      </button>
    </>
  );
}
