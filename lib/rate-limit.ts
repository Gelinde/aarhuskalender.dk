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

function take(id: string, limit: number, windowMs: number, cost = 1) {
  const amount = Math.max(1, Math.floor(cost));
  const now = Date.now();
  if (buckets.size > 4000) {
    for (const [key, entry] of buckets) {
      if (entry.resetAt <= now) buckets.delete(key);
    }
  }

  const current = buckets.get(id);
  if (!current || current.resetAt <= now) {
    if (amount > limit) return false;
    buckets.set(id, { count: amount, resetAt: now + windowMs });
    return true;
  }
  if (current.count + amount > limit) return false;
  current.count += amount;
  return true;
}

export async function rateLimitOk(bucket: string, limit: number, windowMs: number, cost = 1) {
  return take(await clientId(bucket), limit, windowMs, cost);
}

export async function assertRateLimit(
  bucket: string,
  limit: number,
  windowMs: number,
  cost = 1,
) {
  if (!(await rateLimitOk(bucket, limit, windowMs, cost))) {
    throw new Error("For mange forsøg. Vent et øjeblik.");
  }
}
