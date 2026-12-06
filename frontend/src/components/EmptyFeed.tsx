import { Link } from "react-router";

export function EmptyFeed() {
  return (
    <section>
      <p>No posts yet</p>
      <Link to="/posts/new">New post</Link>
    </section>
  );
}
