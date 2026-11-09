import { redirect } from "next/navigation";
import { auth } from "@/auth";

/** Returns the signed-in user's id or redirects to sign-in, returning here afterwards. */
export async function requireUserId(returnTo: string): Promise<string> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) redirect(`/sign-in?callbackUrl=${encodeURIComponent(returnTo)}`);
  return id;
}
