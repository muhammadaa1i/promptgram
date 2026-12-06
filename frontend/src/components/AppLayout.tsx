import { Link, Outlet } from "react-router";
import { useMe } from "@/hooks/use-me";
import styles from "./AppLayout.module.css";

/** Member pages: header (brand, New post, own profile) above the screen. */
export function AppLayout() {
  const username = useMe().data?.username;
  return (
    <>
      <header className={styles.header}>
        <Link to="/" className={styles.brand}>
          PromptGram
        </Link>
        <nav aria-label="Main" className={styles.nav}>
          <Link to="/posts/new">New post</Link>
          {username ? <Link to={`/u/${username}`}>{username}</Link> : null}
        </nav>
      </header>
      <Outlet />
    </>
  );
}
