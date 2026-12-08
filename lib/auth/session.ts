import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { isAdminEmail } from "@/lib/auth/email";
import { authConfigured, getAuth } from "@/lib/auth/server";

export type AdminUser = { id: string; email: string };

export const getAdminUser = cache(async () => {
  if (!authConfigured()) return null;

  const { data, error } = await getAuth().getSession();
  if (error || !data?.user?.email || !isAdminEmail(data.user.email)) return null;

  return { id: data.user.id, email: data.user.email } satisfies AdminUser;
});

export async function requireAdmin() {
  const user = await getAdminUser();
  if (!user) redirect("/login");
  return user;
}
