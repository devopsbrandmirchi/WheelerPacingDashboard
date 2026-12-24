import "server-only";
import { randomBytes } from "node:crypto";
import { getDb } from "@/server/mongo/client";
import { AUTH_COLLECTIONS, isRoleId, type UserDoc } from "@/server/mongo/auth-mapping.mjs";
import { hashPassword, verifyPassword } from "./password";

export type RoleId = "admin" | "emp";

export interface AuthUser {
  id: string;
  username: string;
  passwordHash: string;
  roleId: RoleId;
}

function toAuthUser(doc: UserDoc): AuthUser {
  return { id: doc._id, username: doc.username, passwordHash: doc.passwordHash, roleId: doc.roleId };
}

async function usersCol() {
  const db = await getDb();
  return db.collection<UserDoc>(AUTH_COLLECTIONS.users);
}

export async function findUserById(id: string): Promise<AuthUser | null> {
  const doc = await (await usersCol()).findOne({ _id: id });
  return doc ? toAuthUser(doc) : null;
}

export async function findUserByUsername(username: string): Promise<AuthUser | null> {
  const needle = username.trim();
  if (!needle) return null;
  const doc = await (await usersCol()).findOne({ username: { $regex: `^${escapeRegex(needle)}$`, $options: "i" } });
  return doc ? toAuthUser(doc) : null;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function authenticate(username: string, password: string): Promise<AuthUser | null> {
  const user = await findUserByUsername(username);
  if (!user) return null;
  return verifyPassword(password, user.passwordHash) ? user : null;
}

export async function upsertUser(username: string, password: string, roleId: RoleId): Promise<AuthUser> {
  if (!isRoleId(roleId)) throw new Error("roleId must be admin or emp");
  const col = await usersCol();
  const existing = await findUserByUsername(username);
  const user: AuthUser = {
    id: existing?.id ?? `u_${Date.now().toString(36)}`,
    username: username.trim(),
    passwordHash: hashPassword(password),
    roleId,
  };
  await col.updateOne(
    { _id: user.id },
    { $set: { username: user.username, passwordHash: user.passwordHash, roleId: user.roleId } },
    { upsert: true },
  );
  return user;
}

export async function removeUser(username: string): Promise<boolean> {
  const existing = await findUserByUsername(username);
  if (!existing) return false;
  const result = await (await usersCol()).deleteOne({ _id: existing.id });
  return result.deletedCount === 1;
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<"ok" | "invalid-current" | "invalid-new"> {
  if (!newPassword) return "invalid-new";
  const user = await findUserById(userId);
  if (!user || !verifyPassword(currentPassword, user.passwordHash)) return "invalid-current";
  await (await usersCol()).updateOne({ _id: user.id }, { $set: { passwordHash: hashPassword(newPassword) } });
  return "ok";
}

export async function listEmpUsernames(): Promise<string[]> {
  const docs = await (await usersCol())
    .find({ roleId: "emp" }, { projection: { username: 1 } })
    .sort({ username: 1 })
    .toArray();
  return docs.map((doc) => doc.username);
}

/** Creates an emp login. Does not update an existing username. */
export async function createEmpUser(
  username: string,
  password: string,
): Promise<"ok" | "invalid-username" | "invalid-password" | "exists"> {
  const name = username.trim();
  if (!name) return "invalid-username";
  if (!password) return "invalid-password";
  if (await findUserByUsername(name)) return "exists";

  try {
    await (await usersCol()).insertOne({
      _id: `u_${randomBytes(8).toString("hex")}`,
      username: name,
      passwordHash: hashPassword(password),
      roleId: "emp",
    });
    return "ok";
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && error.code === 11000) return "exists";
    throw error;
  }
}
