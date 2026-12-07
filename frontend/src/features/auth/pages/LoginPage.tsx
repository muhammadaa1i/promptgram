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
      <LoginForm sessionEnded={isSessionEnded(state)} />
      <p>
        No account yet? <Link to="/register">Register</Link>
      </p>
    </main>
  );
}
