import { Link, useLocation } from "react-router";
import { isSessionEnded } from "../lib/session-ended";
import { LoginForm } from "../components/LoginForm";
import { useForgetLogout } from "../hooks/use-forget-logout";

export function LoginPage() {
  const { state } = useLocation();
  useForgetLogout();
  return (
    <main>
      <h1>Log in</h1>
      {isSessionEnded(state) ? (
        <p role="status">Your session ended. Log in again.</p>
      ) : null}
      <LoginForm />
      <p>
        No account yet? <Link to="/register">Register</Link>
      </p>
    </main>
  );
}
