import { isPublicHostname } from "@/lib/http-url";

export function normalizeSourceUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    try {
      parsed = new URL(`https://${trimmed}`);
    } catch {
      return "";
    }
  }

  parsed.protocol = "https:";
  parsed.username = "";
  parsed.password = "";
  parsed.hash = "";
  parsed.hostname = parsed.hostname.replace(/^www\./i, "").toLowerCase();
  parsed.pathname = parsed.pathname.replace(/\/+$/, "") || "/";

  if (!isPublicHostname(parsed.hostname)) return "";

  if (parsed.pathname === "/" && !parsed.search) {
    return `https://${parsed.host}`;
  }

  return parsed.toString();
}
