import { ALLOWED_EXTENSIONS, MAX_BYTES } from "@/attachments/attachment-rules";

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  // no dot, a leading dot only (".png") or a trailing dot ("a."): no type
  if (dot <= 0 || dot === name.length - 1) return "";
  return name.slice(dot + 1).toLowerCase();
}

/** Why a picked file cannot be uploaded, as a phrase to put after its name
 *  ("a.png is empty"), or null when it may go. */
export function checkFile(file: File): string | null {
  if (file.size === 0) return "is empty";
  if (file.size > MAX_BYTES) return "is over 5 MB";
  const ext = extensionOf(file.name);
  const known = (ALLOWED_EXTENSIONS as readonly string[]).includes(ext);
  if (!known) {
    return `is not an allowed type (${ALLOWED_EXTENSIONS.join(", ")})`;
  }
  return null;
}
