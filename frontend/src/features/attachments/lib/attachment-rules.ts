// Limits of docs/api.md ("Attachments"). The browser checks them first to
// save a round trip; the server still decides, by the bytes.

export const MAX_FILES = 4;
export const MAX_BYTES = 5 * 1024 * 1024;

/** Extensions the server may accept (images, PDF, plain text). */
export const ALLOWED_EXTENSIONS = [
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "pdf",
  "txt",
  "md",
  "csv",
  "json",
] as const;

/** The `accept` attribute of the file input. */
export const ACCEPT = ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(",");
