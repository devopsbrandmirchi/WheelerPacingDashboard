"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/server/auth/dal";
import { changePassword, createEmpUser } from "@/server/auth/users";

export interface PasswordState {
  error?: string;
  success?: string;
}

export interface AddEmpState {
  error?: string;
  success?: string;
}

export async function updatePasswordAction(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const session = await verifySession();
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { error: "Enter the current password and the new password twice." };
  }
  if (newPassword !== confirmPassword) {
    return { error: "The new passwords do not match." };
  }

  const result = await changePassword(session.id, currentPassword, newPassword);
  if (result === "invalid-current") return { error: "Current password is incorrect." };
  if (result === "invalid-new") return { error: "Enter a new password." };
  return { success: "Password updated." };
}

export async function addEmpUserAction(_prev: AddEmpState, formData: FormData): Promise<AddEmpState> {
  const session = await verifySession();
  if (session.roleId !== "admin") return { error: "Only an admin can add an employee." };

  const username = String(formData.get("empUsername") ?? "");
  const password = String(formData.get("empPassword") ?? "");
  const confirmPassword = String(formData.get("empConfirmPassword") ?? "");

  if (!username.trim() || !password || !confirmPassword) {
    return { error: "Enter the manager username and the password twice." };
  }
  if (password !== confirmPassword) {
    return { error: "The passwords do not match." };
  }

  const result = await createEmpUser(username, password);
  if (result === "invalid-username") return { error: "Enter a manager username." };
  if (result === "invalid-password") return { error: "Enter a password." };
  if (result === "exists") return { error: "That username is already in use." };
  revalidatePath("/profile");
  return { success: "Employee added." };
}
