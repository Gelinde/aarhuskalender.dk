import "server-only";

import { headers } from "next/headers";

type Entry = { count: number; resetAt: number };

const buckets = new Map<string, Entry>();

async function clientId(bucket: string) {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || requestHeaders.get("x-real-ip") || "local";
  return `${bucket}:${ip}`;
}

function take(id: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (buckets.size > 4000) {
    for (const [key, entry] of buckets) {
      if (entry.resetAt <= now) buckets.delete(key);
    }
  }

  const current = buckets.get(id);
  if (!current || current.resetAt <= now) {
    buckets.set(id, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}

export async function rateLimitOk(bucket: string, limit: number, windowMs: number) {
  return take(await clientId(bucket), limit, windowMs);
}

export async function assertRateLimit(bucket: string, limit: number, windowMs: number) {
  if (!(await rateLimitOk(bucket, limit, windowMs))) {
    throw new Error("For mange forsøg. Vent et øjeblik.");
  }
}
