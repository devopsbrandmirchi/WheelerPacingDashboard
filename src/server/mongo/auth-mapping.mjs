/**
 * MongoDB login collections (TD-015). No secrets: passwords are stored only as hashes by the auth scripts.
 */

export const AUTH_COLLECTIONS = { users: "users", roles: "roles" };

export const ROLE_IDS = ["admin", "emp"];

/** @typedef {{ _id: "admin" | "emp"; name: string }} RoleDoc */
/** @typedef {{ _id: string; username: string; passwordHash: string; roleId: "admin" | "emp" }} UserDoc */

/** @returns {RoleDoc[]} */
export function buildRoleDocuments() {
  return [
    { _id: "admin", name: "admin" },
    { _id: "emp", name: "emp" },
  ];
}

export const ROLES_VALIDATOR = {
  $jsonSchema: {
    bsonType: "object",
    required: ["_id", "name"],
    additionalProperties: false,
    properties: {
      _id: { enum: ROLE_IDS },
      name: { bsonType: "string" },
    },
  },
};

export const USERS_VALIDATOR = {
  $jsonSchema: {
    bsonType: "object",
    required: ["_id", "username", "passwordHash", "roleId"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string" },
      username: { bsonType: "string" },
      passwordHash: { bsonType: "string" },
      roleId: { enum: ROLE_IDS },
    },
  },
};

/**
 * @param {unknown} value
 * @returns {value is "admin" | "emp"}
 */
export function isRoleId(value) {
  return value === "admin" || value === "emp";
}
