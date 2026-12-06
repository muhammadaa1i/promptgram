// jsdom's File cannot go through Node's fetch (it is sent as "[object
// Blob]"), so tests write the multipart body by hand.

function head(name: string, file: File | null): string {
  const filename = file ? `; filename="${file.name}"` : "";
  const type = file
    ? `\r\nContent-Type: ${file.type || "application/octet-stream"}`
    : "";
  return `Content-Disposition: form-data; name="${name}"${filename}${type}`;
}

function bytesOf(blob: Blob): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("could not read the file"));
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.readAsArrayBuffer(blob);
  });
}

/** The same request with its FormData body as multipart bytes. */
export async function withMultipart(init: RequestInit): Promise<RequestInit> {
  const form = init.body as FormData;
  const boundary = `----test-${Math.random().toString(16).slice(2)}`;
  const text = new TextEncoder();
  const chunks: Uint8Array[] = [];
  for (const [name, value] of form.entries()) {
    const file = typeof value === "string" ? null : value;
    chunks.push(text.encode(`--${boundary}\r\n${head(name, file)}\r\n\r\n`));
    chunks.push(file ? await bytesOf(file) : text.encode(String(value)));
    chunks.push(text.encode("\r\n"));
  }
  chunks.push(text.encode(`--${boundary}--\r\n`));
  const headers = new Headers(init.headers);
  headers.set("Content-Type", `multipart/form-data; boundary=${boundary}`);
  const body = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (const chunk of chunks) {
    body.set(chunk, at);
    at += chunk.length;
  }
  return { ...init, headers, body };
}
