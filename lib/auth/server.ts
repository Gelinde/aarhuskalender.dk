import { createNeonAuth } from "@neon/auth/next/server";

let cached: ReturnType<typeof createNeonAuth> | null = null;

export function authConfigured() {
  return Boolean(process.env.NEON_AUTH_BASE_URL && process.env.NEON_AUTH_COOKIE_SECRET);
}

export function getAuth() {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !secret) {
    throw new Error("Missing NEON_AUTH_BASE_URL or NEON_AUTH_COOKIE_SECRET");
  }
  cached ??= createNeonAuth({
    baseUrl,
    cookies: { secret },
  });
  return cached;
}
