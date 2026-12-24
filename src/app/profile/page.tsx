import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { logoutAction } from "@/app/login/actions";
import { AdminAddEmpForm } from "@/components/auth/AdminAddEmpForm";
import { ProfilePasswordForm } from "@/components/auth/ProfilePasswordForm";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { verifySession } from "@/server/auth/dal";
import { listEmpUsernames } from "@/server/auth/users";

export const metadata: Metadata = {
  title: "Profile - Wheeler Search Pacing Dashboard",
};

async function ProfileView() {
  const user = await verifySession();
  const roleLabel = user.roleId === "admin" ? "Admin" : "Employee";
  const empUsernames = user.roleId === "admin" ? await listEmpUsernames() : [];
  const isAdmin = user.roleId === "admin";

  return (
    <div className="wd-app">
      <DashboardHeader subtitle="Signed-in account" activeNav={null} />
      <main className="wd-main">
        <div className={`wd-profile${isAdmin ? " wd-profile--admin" : ""}`}>
          <header className="wd-profile__intro">
            <h2 id="profile-heading" className="wd-profile__title">
              Profile
            </h2>
            <p className="wd-profile__hint">This is the account currently signed in.</p>
          </header>
          <div className="wd-profile__grid">
            <section className="wd-profile__card" aria-labelledby="profile-heading">
              <div className="wd-profile__identity">
                <div>
                  <p className="wd-profile__kicker">Username</p>
                  <p className="wd-profile__username">{user.username}</p>
                </div>
                <span className={`wd-profile__badge${isAdmin ? " wd-profile__badge--admin" : ""}`}>
                  {roleLabel} <span className="wd-profile__roleid">({user.roleId})</span>
                </span>
              </div>
              <ProfilePasswordForm />
              <div className="wd-profile__actions">
                <Link href="/pacing" className="wd-profile__back">
                  Back to Pacing
                </Link>
                <form action={logoutAction}>
                  <button type="submit" className="wd-login__submit">
                    Sign out
                  </button>
                </form>
              </div>
            </section>
            {isAdmin ? (
              <section className="wd-profile__card" aria-labelledby="add-employee-heading">
                <AdminAddEmpForm usernames={empUsernames} />
              </section>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}

/** Signed-in profile. Session is read at request time; the page is never prerendered with a user. */
export default function ProfilePage() {
  return (
    <Suspense fallback={null}>
      <ProfileView />
    </Suspense>
  );
}
