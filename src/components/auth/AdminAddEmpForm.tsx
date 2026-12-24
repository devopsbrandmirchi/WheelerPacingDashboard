"use client";

import { useActionState } from "react";
import { addEmpUserAction, type AddEmpState } from "@/app/profile/actions";

export function AdminAddEmpForm({ usernames }: { usernames: string[] }) {
  const [state, action, pending] = useActionState(addEmpUserAction, {} as AddEmpState);
  return (
    <div className="wd-profile__admin">
      <h3 id="add-employee-heading" className="wd-profile__subtitle">
        Add employee
      </h3>
      <p className="wd-profile__hint">Create an emp login for a manager.</p>
      {usernames.length > 0 ? (
        <div className="wd-profile__team">
          <p className="wd-profile__kicker">Current employees</p>
          <ul className="wd-profile__emplist">
            {usernames.map((username) => (
              <li key={username}>{username}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <form className="wd-login__form" action={action}>
        <label className="wd-login__label" htmlFor="empUsername">
          Manager username
        </label>
        <input id="empUsername" name="empUsername" autoComplete="off" required />
        <label className="wd-login__label" htmlFor="empPassword">
          Password
        </label>
        <input id="empPassword" name="empPassword" type="password" autoComplete="new-password" required />
        <label className="wd-login__label" htmlFor="empConfirmPassword">
          Confirm password
        </label>
        <input
          id="empConfirmPassword"
          name="empConfirmPassword"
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
          {pending ? "Adding…" : "Add employee"}
        </button>
      </form>
    </div>
  );
}
