import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { supabaseServiceRoleKey } from "@/lib/supabase/env";

const TTL_MS = 60 * 60 * 1000;

type Payload = { e: string; exp: number; u: 0 | 1 };

function secret() {
  return process.env.NEWSLETTER_TOKEN_SECRET || supabaseServiceRoleKey();
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function signPreferenceToken(email: string, canUpdate: boolean) {
  const body = Buffer.from(
    JSON.stringify({ e: email, exp: Date.now() + TTL_MS, u: canUpdate ? 1 : 0 } satisfies Payload),
  ).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function verifyPreferenceToken(email: string, token: string) {
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return { ok: false as const };

  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = sign(body);
  const left = Buffer.from(sig);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) {
    return { ok: false as const };
  }

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Payload;
    if (payload.e !== email || payload.exp < Date.now()) return { ok: false as const };
    return { ok: true as const, canUpdate: payload.u === 1 };
  } catch {
    return { ok: false as const };
  }
}
