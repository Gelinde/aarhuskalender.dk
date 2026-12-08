import type { NextConfig } from "next";
import { ADMIN_PATH } from "./lib/admin/path";

const noIndexHeaders = [
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
];

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  },
];

if (process.env.NODE_ENV === "production") {
  securityHeaders.push({
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  });
}

function imageRemotePatterns() {
  const hosts = new Set(["cdn.aarhuskalender.dk", "aarhuskalender.dk"]);
  const wordpress = process.env.WORDPRESS_URL;
  if (wordpress) {
    try {
      const url = new URL(wordpress);
      if (url.protocol === "https:") hosts.add(url.hostname);
    } catch {
      // ignore invalid WORDPRESS_URL
    }
  }
  return [...hosts].map((hostname) => ({
    protocol: "https" as const,
    hostname,
  }));
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: imageRemotePatterns(),
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "9mb",
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: ADMIN_PATH, headers: noIndexHeaders },
      { source: `${ADMIN_PATH}/:path*`, headers: noIndexHeaders },
      { source: "/login", headers: noIndexHeaders },
      { source: "/login/:path*", headers: noIndexHeaders },
    ];
  },
};

export default nextConfig;
