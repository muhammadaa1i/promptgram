import { MAX_FILES } from "@/attachments/attachment-rules";
import { checkFile } from "@/attachments/check-file";

export interface PickedFiles {
  accepted: File[];
  /** One line per file left out, with its name and the reason. */
  rejected: string[];
}

/** Sort what the member picked: files that may go (up to `free` places) and
 *  a reason for each one that may not. The server still has the last word. */
export function splitPicked(files: File[], free: number): PickedFiles {
  const accepted: File[] = [];
  const rejected: string[] = [];
  for (const file of files) {
    const reason = checkFile(file);
    if (reason !== null) {
      rejected.push(`${file.name} ${reason}`);
    } else if (accepted.length >= free) {
      rejected.push(
        `${file.name} was not added: limit of ${MAX_FILES} files reached`,
      );
    } else {
      accepted.push(file);
    }
  }
  return { accepted, rejected };
}
