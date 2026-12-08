import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import { ADMIN_PATH, isAdminPath } from "@/lib/admin/path";
import { isAdminEmail } from "@/lib/auth/email";
import { authConfigured, getAuth } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Log ind",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  if (authConfigured()) {
    const auth = getAuth();
    const { data } = await auth.getSession();
    const email = data?.user?.email;
    if (email && isAdminEmail(email)) redirect(ADMIN_PATH);
    if (email) await auth.signOut();
  }

  const params = await searchParams;
  const nextValue = Array.isArray(params.next) ? params.next[0] : params.next;
  const next = nextValue && isAdminPath(nextValue) ? nextValue : ADMIN_PATH;

  return (
    <main className="flex flex-1 items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8">
        <h1 className="mb-6 text-3xl tracking-normal">Log ind</h1>
        <LoginForm next={next} />
      </div>
    </main>
  );
}
