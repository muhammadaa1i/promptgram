import { useCooldown } from "@/shared/hooks/use-cooldown";

interface UploadFailedProps {
  name: string;
  message: string;
  /** Seconds to wait before Retry works (a 429), else null. */
  retryAfter: number | null;
  onRetry: () => void;
  onRemove: () => void;
}

export function UploadFailed({
  name,
  message,
  retryAfter,
  onRetry,
  onRemove,
}: UploadFailedProps) {
  const wait = useCooldown(retryAfter ?? 0);
  return (
    <>
      <span>{message}</span>
      <button
        type="button"
        aria-label={`Retry ${name}`}
        disabled={wait.left > 0}
        onClick={onRetry}
      >
        {wait.left > 0 ? `Retry in ${wait.left} s` : "Retry"}
      </button>
      <button type="button" aria-label={`Remove ${name}`} onClick={onRemove}>
        Remove
      </button>
    </>
  );
}
