"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { signInAction, signInWithGitHubAction, signUpAction, type AuthFormState } from "./actions";

type FormProps = { callbackUrl: string; githubEnabled: boolean };

function Heading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-8">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1.5 text-sm text-text-muted">{subtitle}</p>
    </div>
  );
}

function GitHubButton({ callbackUrl }: { callbackUrl: string }) {
  return (
    <>
      <div className="my-6 flex items-center gap-3 text-xs text-text-subtle">
        <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
      </div>
      <form action={signInWithGitHubAction}>
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <Button type="submit" size="lg" className="w-full">
          Continue with GitHub
        </Button>
      </form>
    </>
  );
}

export function SignInForm({ callbackUrl, githubEnabled }: FormProps) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signInAction, null);
  return (
    <>
      <Heading title="Welcome back" subtitle="Sign in to open your designs." />
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <FormError message={state?.error} />
        <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state?.values?.email} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <Button type="submit" variant="primary" size="lg" className="mt-2 w-full" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      {githubEnabled ? <GitHubButton callbackUrl={callbackUrl} /> : null}
      <p className="mt-8 text-center text-sm text-text-muted">
        New here?{" "}
        <Link className="font-medium text-primary hover:underline" href={`/sign-up?callbackUrl=${encodeURIComponent(callbackUrl)}`}>
          Create an account
        </Link>
      </p>
    </>
  );
}

export function SignUpForm({ callbackUrl, githubEnabled }: FormProps) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signUpAction, null);
  return (
    <>
      <Heading title="Create your account" subtitle="Free forever for personal projects." />
      <form action={action} className="flex flex-col gap-4" noValidate>
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <FormError message={state?.error} />
        <Field label="Name" name="name" autoComplete="name" required defaultValue={state?.values?.name} error={state?.fieldErrors?.name} />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state?.values?.email}
          error={state?.fieldErrors?.email}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          hint="At least 8 characters."
          error={state?.fieldErrors?.password}
        />
        <Button type="submit" variant="primary" size="lg" className="mt-2 w-full" disabled={pending}>
          {pending ? "Creating account…" : "Create account"}
        </Button>
      </form>
      {githubEnabled ? <GitHubButton callbackUrl={callbackUrl} /> : null}
      <p className="mt-8 text-center text-sm text-text-muted">
        Already have an account?{" "}
        <Link className="font-medium text-primary hover:underline" href={`/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`}>
          Sign in
        </Link>
      </p>
    </>
  );
}
