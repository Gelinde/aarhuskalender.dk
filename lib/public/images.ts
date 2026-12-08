import type { ImageProps } from "next/image";

export const TRUSTED_IMAGE_HOSTS = ["cdn.aarhuskalender.dk", "aarhuskalender.dk"] as const;

export function shouldOptimizeImage(src: ImageProps["src"]) {
  if (typeof src !== "string") return true;
  if (src.startsWith("/") && !src.startsWith("//")) return true;
  try {
    const url = new URL(src);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    return TRUSTED_IMAGE_HOSTS.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`),
    );
  } catch {
    return false;
  }
}
