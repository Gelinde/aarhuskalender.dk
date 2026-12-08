import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { isAdminEmail } from "@/lib/auth/email";
import { createAuthClient } from "@/lib/supabase/server";

export const getAdminUser = cache(async () => {
  const supabase = await createAuthClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminEmail(user.email)) return null;
  return user;
});

export async function requireAdmin() {
  const user = await getAdminUser();
  if (!user) redirect("/login");
  return user;
}
