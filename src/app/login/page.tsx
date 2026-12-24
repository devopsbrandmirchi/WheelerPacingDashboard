import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Sign in - Wheeler Search Pacing Dashboard",
};

export default function LoginPage() {
  return (
    <div className="wd-login">
      <div className="wd-login__card">
        <div className="wd-logo" role="img" aria-label="Wheeler">
          <span className="wd-logo__word">
            <span>wh</span>eeler.
          </span>
          <span className="wd-logo__tag">The Single Source for Marketing</span>
        </div>
        <h1 className="wd-login__title">Wheeler Search Pacing Dashboard</h1>
        <p className="wd-login__hint">Sign in with your named account.</p>
        <LoginForm />
      </div>
    </div>
  );
}
