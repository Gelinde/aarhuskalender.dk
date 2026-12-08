const PRIVATE_H4 = /^(?:10|127|0)\.|^192\.168\.|^169\.254\.|^172\.(?:1[6-9]|2\d|3[01])\.|^100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|^198\.(?:18|19)\./;

export function isPublicHostname(hostname: string) {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".localhost") || host === "0.0.0.0") {
    return false;
  }
  if (host === "::1" || host === "0:0:0:0:0:0:0:1") return false;
  if (host.includes(":")) {
    return !(host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd"));
  }
  if (PRIVATE_H4.test(host)) return false;
  const parts = host.split(".");
  if (parts.length === 4 && parts.every((part) => /^\d{1,3}$/.test(part))) {
    const first = Number(parts[0]);
    if (first >= 224) return false;
  }
  return true;
}

export function parseHttpUrl(value: string | null | undefined) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  if (parsed.username || parsed.password) return null;
  if (!isPublicHostname(parsed.hostname)) return null;
  return parsed.toString();
}

export function requireHttpUrl(value: string, message = "Linket skal være http eller https") {
  const url = parseHttpUrl(value);
  if (!url) throw new Error(message);
  return url;
}

export function requireHttpsUrl(value: string, message = "Linket skal være https") {
  const url = parseHttpUrl(value);
  if (!url || !url.startsWith("https:")) throw new Error(message);
  return url;
}

export function optionalHttpUrl(
  value: string | null | undefined,
  message = "Linket skal være http eller https",
) {
  if (!value?.trim()) return null;
  return requireHttpUrl(value, message);
}

export function telHref(phone: string) {
  const cleaned = phone.replace(/[^\d+]/g, "");
  if (!cleaned || cleaned === "+") return null;
  return `tel:${cleaned}`;
}
