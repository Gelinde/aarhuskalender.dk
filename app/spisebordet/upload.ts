"use server";

import { uploadToWordpress } from "@/lib/admin/wordpress";
import { getAdminUser } from "@/lib/auth/session";
import { rateLimitOk } from "@/lib/rate-limit";

export async function uploadCoverImage(formData: FormData) {
  const user = await getAdminUser();
  if (!user) return { ok: false as const, error: "Ikke logget ind" };
  if (!(await rateLimitOk("cover-upload", 30, 15 * 60 * 1000))) {
    return { ok: false as const, error: "For mange forsøg. Vent et øjeblik." };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false as const, error: "Vælg et billede" };
  }

  try {
    const url = await uploadToWordpress(file);
    return { ok: true as const, url };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Upload fejlede",
    };
  }
}
