"use server";

import { redirect } from "next/navigation";
import { ADMIN_PATH, isAdminPath } from "@/lib/admin/path";
import { isAdminEmail } from "@/lib/auth/email";
import { rateLimitOk } from "@/lib/rate-limit";
import { createAuthClient } from "@/lib/supabase/server";

function safeNext(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return ADMIN_PATH;
  if (isAdminPath(value)) return value;
  return ADMIN_PATH;
}

export async function signIn(_prev: string | null, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  if (!email || !password) {
    return "Udfyld email og adgangskode";
  }
  if (!(await rateLimitOk("login", 8, 15 * 60 * 1000))) {
    return "For mange forsøg. Vent et øjeblik.";
  }

  const supabase = await createAuthClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return "Forkert email eller adgangskode";

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminEmail(user.email)) {
    await supabase.auth.signOut();
    return "Du har ikke adgang";
  }

  redirect(next);
}

export async function signOut() {
  const supabase = await createAuthClient();
  await supabase.auth.signOut();
  redirect("/login");
}
