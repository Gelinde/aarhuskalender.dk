import "server-only";

import { requireAdmin } from "@/lib/auth/session";
import { createDb } from "@/lib/db/client";

export async function createAdminClient() {
  await requireAdmin();
  return createDb();
}
