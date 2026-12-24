"use client";

import { useActionState } from "react";
import { updatePasswordAction, type PasswordState } from "@/app/profile/actions";

export function ProfilePasswordForm() {
  const [state, action, pending] = useActionState(updatePasswordAction, {} as PasswordState);
  return (
    <form className="wd-login__form wd-profile__password" action={action}>
      <h3 className="wd-profile__subtitle">Update password</h3>
      <label className="wd-login__label" htmlFor="currentPassword">
        Current password
      </label>
      <input
        id="currentPassword"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
      />
      <label className="wd-login__label" htmlFor="newPassword">
        New password
      </label>
      <input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required />
      <label className="wd-login__label" htmlFor="confirmPassword">
        Confirm new password
      </label>
      <input
        id="confirmPassword"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
      />
      {state.error ? (
        <p className="wd-login__error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="wd-profile__success" role="status">
          {state.success}
        </p>
      ) : null}
      <button type="submit" className="wd-login__submit" disabled={pending}>
        {pending ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
