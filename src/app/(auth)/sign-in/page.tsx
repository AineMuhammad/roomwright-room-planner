import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, githubEnabled } from "@/auth";
import { safePath } from "@/lib/safe-path";
import { SignInForm } from "../auth-forms";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const { callbackUrl } = await searchParams;
  const target = safePath(callbackUrl);
  if ((await auth())?.user) redirect(target);
  return <SignInForm callbackUrl={target} githubEnabled={githubEnabled} />;
}
