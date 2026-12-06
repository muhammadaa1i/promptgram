import { Link } from "react-router";
import { RegisterForm } from "../components/RegisterForm";

export function RegisterPage() {
  return (
    <main>
      <h1>Register</h1>
      <RegisterForm />
      <p>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </main>
  );
}
