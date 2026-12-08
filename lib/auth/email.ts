export function isAdminEmail(email: string | null | undefined) {
  if (!email) return false;

  const allowed = process.env.ADMIN_EMAIL?.split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  if (!allowed || allowed.length === 0) return false;
  return allowed.includes(email.toLowerCase());
}
