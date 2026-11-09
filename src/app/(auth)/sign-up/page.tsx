import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, githubEnabled } from "@/auth";
import { safePath } from "@/lib/safe-path";
import { SignUpForm } from "../auth-forms";

export const metadata: Metadata = { title: "Create account" };

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  const { callbackUrl } = await searchParams;
  const target = safePath(callbackUrl);
  if ((await auth())?.user) redirect("/designs");
  return <SignUpForm callbackUrl={target} githubEnabled={githubEnabled} />;
}
