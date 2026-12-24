export const AUTH_COLLECTIONS: { users: "users"; roles: "roles" };
export const ROLE_IDS: ["admin", "emp"];
export type RoleId = "admin" | "emp";
export interface RoleDoc {
  _id: RoleId;
  name: string;
}
export interface UserDoc {
  _id: string;
  username: string;
  passwordHash: string;
  roleId: RoleId;
}
export function buildRoleDocuments(): RoleDoc[];
export const ROLES_VALIDATOR: Record<string, unknown>;
export const USERS_VALIDATOR: Record<string, unknown>;
export function isRoleId(value: unknown): value is RoleId;
