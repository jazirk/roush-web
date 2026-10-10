"use client";

import { use } from "react";
import { login } from "../actions";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { Field, inputCls } from "@/components/admin/ui";

export function LoginForm({ nextPromise }: { nextPromise: Promise<string> }) {
  const next = use(nextPromise);
  return (
    <ActionForm action={login} className="mt-6 flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <Field label="Email">
        <input name="email" type="email" autoComplete="username" required className={inputCls} />
      </Field>
      <Field label="Password">
        <input name="password" type="password" autoComplete="current-password" required className={inputCls} />
      </Field>
      <SubmitButton tone="accent" className="mt-2 h-12 w-full">Sign in</SubmitButton>
    </ActionForm>
  );
}
