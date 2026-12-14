/** Can the edited text be sent? Only when it says something and is not
 *  what the comment already says. The API trims, so spaces around the
 *  text are no change. */
export function canSaveEdit(typed: string, saved: string): boolean {
  const next = typed.trim();
  return next !== "" && next !== saved.trim();
}
