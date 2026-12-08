import { slugify } from "@/lib/slug";

const MAX_BYTES = 8 * 1024 * 1024;

function sniffImage(bytes: Uint8Array) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  if (bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    return "image/gif";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

function filenameOf(file: File, type: string) {
  const fromType =
    type === "image/png" ? "png" : type === "image/webp" ? "webp" : type === "image/gif" ? "gif" : "jpg";
  const ext = fromType;
  const base = slugify(file.name.replace(/\.[^.]+$/, "")) || "billede";
  return `${base}.${ext}`;
}

export async function uploadToWordpress(file: File) {
  if (file.size > MAX_BYTES) {
    throw new Error("Billedet må højst være 8 MB");
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const type = sniffImage(bytes);
  if (!type) {
    throw new Error("Billedet skal være JPEG, PNG, WebP eller GIF");
  }

  const base = process.env.WORDPRESS_URL?.replace(/\/$/, "");
  const username = process.env.WORDPRESS_USERNAME?.trim();
  const password = process.env.WORDPRESS_APPLICATION_PASSWORD?.replace(/\s+/g, "");
  if (!base || !username || !password) {
    throw new Error(
      "WordPress er ikke konfigureret. Tilføj WORDPRESS_URL, WORDPRESS_USERNAME og WORDPRESS_APPLICATION_PASSWORD.",
    );
  }

  const filename = filenameOf(file, type);
  const response = await fetch(`${base}/wp-json/wp/v2/media`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Type": type,
    },
    body: bytes,
    cache: "no-store",
  });

  const raw = await response.text();
  let parsed: unknown = null;
  try {
    parsed = raw ? JSON.parse(raw) : null;
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    const message =
      parsed && typeof parsed === "object" && "message" in parsed
        ? String((parsed as { message: unknown }).message)
        : "Kunne ikke lægge billedet på cdn.aarhuskalender.dk";
    throw new Error(message);
  }

  const url =
    parsed && typeof parsed === "object" && "source_url" in parsed
      ? String((parsed as { source_url: unknown }).source_url)
      : "";
  if (!url) throw new Error("WordPress gav ikke en billed-URL");
  return url;
}
