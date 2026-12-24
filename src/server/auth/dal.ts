import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "./constants";
import { verifySessionToken } from "./session-token";
import { findUserById, type AuthUser } from "./users";

export interface SessionUser {
  id: string;
  username: string;
  roleId: AuthUser["roleId"];
}

async function readUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const payload = await verifySessionToken(token);
  if (!payload) return null;
  const user: AuthUser | null = await findUserById(payload.userId);
  if (!user) return null;
  return { id: user.id, username: user.username, roleId: user.roleId };
}

/** Page / Server Action check. Redirects to /login when the session is missing or the user was removed. */
export const verifySession = cache(async (): Promise<SessionUser> => {
  const user = await readUser();
  if (!user) redirect("/login");
  return user;
});

/** Route Handler check. Returns null instead of redirecting. */
export async function getSessionUser(): Promise<SessionUser | null> {
  return readUser();
}
