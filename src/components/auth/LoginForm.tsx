"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "@/app/login/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {} as LoginState);
  return (
    <form className="wd-login__form" action={action}>
      <label className="wd-login__label" htmlFor="username">
        Username
      </label>
      <input id="username" name="username" autoComplete="username" required />
      <label className="wd-login__label" htmlFor="password">
        Password
      </label>
      <input id="password" name="password" type="password" autoComplete="current-password" required />
      {state.error ? (
        <p className="wd-login__error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button type="submit" className="wd-login__submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
