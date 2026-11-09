"use server";

import { eq } from "drizzle-orm";
import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { hashPassword } from "@/lib/password";
import { safePath } from "@/lib/safe-path";
import { signInSchema, signUpSchema } from "@/lib/validation";

/** Entered values are echoed back so the form can keep them after React resets it. */
export type AuthFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: { name?: string; email?: string };
} | null;

const text = (value: FormDataEntryValue | null) => (typeof value === "string" ? value.slice(0, 254) : "");


export async function signInAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  const values = { email: text(formData.get("email")) };
  if (!parsed.success) return { error: "Enter your email and password.", values };
  try {
    await signIn("credentials", { ...parsed.data, redirectTo: safePath(formData.get("callbackUrl")) });
    return null;
  } catch (error) {
    if (error instanceof AuthError) return { error: "That email and password don't match an account.", values };
    throw error;
  }
}

export async function signUpAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  const values = { name: text(formData.get("name")), email: text(formData.get("email")) };
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { fieldErrors, values };
  }
  const { name, email, password } = parsed.data;
  const db = getDb();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) return { fieldErrors: { email: "An account with this email already exists." }, values };

  await db.insert(users).values({ name, email, passwordHash: await hashPassword(password) });
  await signIn("credentials", { email, password, redirectTo: safePath(formData.get("callbackUrl")) });
  return null;
}

export async function signInWithGitHubAction(formData: FormData) {
  await signIn("github", { redirectTo: safePath(formData.get("callbackUrl")) });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
