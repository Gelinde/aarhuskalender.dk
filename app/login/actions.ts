"use server";

import { redirect } from "next/navigation";
import { ADMIN_PATH, isAdminPath } from "@/lib/admin/path";
import { isAdminEmail } from "@/lib/auth/email";
import { authConfigured, getAuth } from "@/lib/auth/server";
import { rateLimitOk } from "@/lib/rate-limit";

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
  if (!authConfigured()) {
    return "Login er ikke forbundet til Neon Auth endnu";
  }
  if (!(await rateLimitOk("login", 8, 15 * 60 * 1000))) {
    return "For mange forsøg. Vent et øjeblik.";
  }

  const auth = getAuth();
  const { error } = await auth.signIn.email({ email, password });
  if (error || !isAdminEmail(email)) {
    if (!error) await auth.signOut();
    return "Forkert email eller adgangskode";
  }

  redirect(next);
}

export async function signOut() {
  if (authConfigured()) await getAuth().signOut();
  redirect("/login");
}
