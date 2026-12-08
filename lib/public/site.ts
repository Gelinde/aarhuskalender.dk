import { parseHttpUrl } from "@/lib/http-url";

export function siteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (explicit) return explicit;

  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.replace(/^https?:\/\//, "");
  if (vercel) return `https://${vercel}`;

  return "https://aarhuskalender.dk";
}

export function absoluteUrl(path: string) {
  const prefix = path.startsWith("/") ? path : `/${path}`;
  return `${siteUrl()}${prefix}`;
}

export function mediaUrl(value: string) {
  const http = parseHttpUrl(value);
  if (http) return http;
  if (value.startsWith("/") && !value.startsWith("//")) return absoluteUrl(value);
  return "";
}
