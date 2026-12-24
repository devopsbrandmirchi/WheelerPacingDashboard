import { expect, test } from "@playwright/test";
import { AUTH_COLLECTIONS, buildRoleDocuments, isRoleId, ROLE_IDS } from "../src/server/mongo/auth-mapping.mjs";

test.describe("MongoDB users and roles mapping", () => {
  test("roles are admin and emp", () => {
    expect(ROLE_IDS).toEqual(["admin", "emp"]);
    expect(buildRoleDocuments()).toEqual([
      { _id: "admin", name: "admin" },
      { _id: "emp", name: "emp" },
    ]);
    expect(AUTH_COLLECTIONS).toEqual({ users: "users", roles: "roles" });
    expect(isRoleId("admin")).toBe(true);
    expect(isRoleId("emp")).toBe(true);
    expect(isRoleId("manager")).toBe(false);
  });
});
