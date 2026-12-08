import type { MetadataRoute } from "next";
import { ADMIN_PATH } from "@/lib/admin/path";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [ADMIN_PATH, `${ADMIN_PATH}/`, "/login"],
    },
  };
}
