/** What a delete dialog shows: closed, or asking (with the last error). */
export type DeleteStep =
  { kind: "closed" } | { kind: "asking"; error: string | null };
