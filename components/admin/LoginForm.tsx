"use client";

import { useActionState } from "react";
import { signIn } from "@/app/login/actions";
import { Field } from "@/components/admin/Field";

export default function LoginForm({ next }: { next: string }) {
  const [error, action, pending] = useActionState(signIn, null);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <Field label="Email" name="email" type="email" required autoComplete="email" />
      <Field label="Adgangskode" name="password" type="password" required autoComplete="current-password" />
      {error ? <p className="text-sm">{error}</p> : null}
      <button type="submit" className="btn mt-2" disabled={pending}>
        {pending ? "Logger ind…" : "Log ind"}
      </button>
    </form>
  );
}
