import "server-only";

import { createClient } from "@supabase/supabase-js";
import { requireAdmin } from "@/lib/auth/session";
import { supabaseServiceRoleKey, supabaseUrl } from "@/lib/supabase/env";

export async function createAdminClient() {
  await requireAdmin();
  return createClient(supabaseUrl(), supabaseServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
