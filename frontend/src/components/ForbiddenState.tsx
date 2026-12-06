import { Link } from "react-router";

/** Someone else's post: no form, and a way back to it. */
export function ForbiddenState({ postId }: { postId: number }) {
  return (
    <main>
      <h1>Not allowed</h1>
      <p>You can only edit your own posts</p>
      <Link to={`/posts/${postId}`}>Back to the post</Link>
    </main>
  );
}
