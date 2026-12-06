import { useLogout } from "../hooks/use-logout";
import styles from "./LogoutButton.module.css";

export function LogoutButton() {
  const { run, isPending, isError } = useLogout();
  return (
    <>
      <button
        type="button"
        className={styles.logout}
        disabled={isPending}
        onClick={run}
      >
        Log out
      </button>
      <p role="alert" className={styles.logoutError}>
        {isError ? "Could not log out, try again" : null}
      </p>
    </>
  );
}
