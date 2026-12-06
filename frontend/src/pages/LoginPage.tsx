import { Link, useLocation } from "react-router";
import { isSessionEnded } from "@/auth/session-ended";
import { LoginForm } from "@/components/LoginForm";

export function LoginPage() {
  const { state } = useLocation();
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
