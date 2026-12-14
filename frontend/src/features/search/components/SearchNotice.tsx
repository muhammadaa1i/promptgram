/** A line under the title: what to type, or why the text is not sent. */
export function SearchNotice({ message }: { message: string }) {
  return <p role="status">{message}</p>;
}
