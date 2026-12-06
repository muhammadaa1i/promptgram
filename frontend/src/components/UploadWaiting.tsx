interface UploadWaitingProps {
  name: string;
  onRemove: () => void;
}

export function UploadWaiting({ name, onRemove }: UploadWaitingProps) {
  return (
    <>
      <span>Waiting</span>
      <button type="button" aria-label={`Remove ${name}`} onClick={onRemove}>
        Remove
      </button>
    </>
  );
}
