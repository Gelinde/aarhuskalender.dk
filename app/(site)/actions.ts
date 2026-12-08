"use server";

import { signPreferenceToken, verifyPreferenceToken } from "@/lib/newsletter-token";
import { listNewsletterCategories } from "@/lib/public/queries";
import { createPublicClient } from "@/lib/supabase/public";
import { createServiceClient } from "@/lib/supabase/service";
import { rateLimitOk } from "@/lib/rate-limit";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email: string) {
  const trimmed = email.trim().toLowerCase();
  if (!EMAIL.test(trimmed)) return null;
  return trimmed;
}

export async function subscribeNewsletter(email: string) {
  const trimmed = normalizeEmail(email);
  if (!trimmed) {
    return { ok: false as const, error: "Skriv en gyldig e-mail" };
  }
  if (!(await rateLimitOk("newsletter", 8, 15 * 60 * 1000))) {
    return { ok: false as const, error: "For mange forsøg. Vent et øjeblik." };
  }

  const supabase = createPublicClient();
  const { error } = await supabase.from("subscribers").insert({ email: trimmed });
  if (error && error.code !== "23505") {
    return { ok: false as const, error: "Kunne ikke tilmelde. Prøv igen." };
  }

  return {
    ok: true as const,
    token: signPreferenceToken(trimmed, !error),
  };
}

export async function updateNewsletterPreferences(
  email: string,
  slugs: string[],
  token: string,
) {
  const trimmed = normalizeEmail(email);
  if (!trimmed) {
    return { ok: false as const, error: "Skriv en gyldig e-mail" };
  }
  if (!(await rateLimitOk("newsletter-prefs", 12, 15 * 60 * 1000))) {
    return { ok: false as const, error: "For mange forsøg. Vent et øjeblik." };
  }

  const verified = verifyPreferenceToken(trimmed, token);
  if (!verified.ok) {
    return { ok: false as const, error: "Tilmeldingen er udløbet. Prøv igen." };
  }
  if (!verified.canUpdate) {
    return { ok: true as const };
  }

  const allowed = new Set((await listNewsletterCategories()).map((category) => category.slug));
  const selected = [...new Set(slugs)].filter((slug) => allowed.has(slug));

  const supabase = createServiceClient();
  const { error } = await supabase
    .from("subscribers")
    .update({ interests: selected })
    .eq("email", trimmed);
  if (error) {
    return { ok: false as const, error: "Kunne ikke gemme. Prøv igen." };
  }

  return { ok: true as const };
}
