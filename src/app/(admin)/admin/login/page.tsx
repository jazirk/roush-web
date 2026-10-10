import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ink p-6">
      <div className="w-full max-w-[400px] rounded-3xl bg-white p-8">
        <div className="flex items-baseline gap-1.5">
          <span className="font-display text-[26px] font-bold">ROUSH</span>
          <span className="inline-block h-2 w-2 rounded-full bg-accent" />
          <span className="ms-1 text-sm text-muted">Admin</span>
        </div>
        <h1 className="mt-6 font-display text-2xl font-bold">Sign in</h1>
        <p className="mt-1 text-sm text-muted">Use the email and password your manager gave you.</p>
        <Suspense>
          <LoginForm nextPromise={searchParams.then((s) => (typeof s.next === "string" ? s.next : ""))} />
        </Suspense>
      </div>
    </main>
  );
}
