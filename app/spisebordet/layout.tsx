import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, LogOut } from "lucide-react";
import { signOut } from "@/app/login/actions";
import AdminNav from "@/components/admin/Nav";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Admin",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: LayoutProps<"/spisebordet">) {
  await requireAdmin();

  return (
    <div className="flex min-h-full flex-1 text-base">
      <aside className="sticky top-0 flex h-svh w-60 shrink-0 flex-col gap-8 self-start overflow-y-auto border-r border-black/10 bg-white px-4 py-8">
        <Link href="/spisebordet" className="font-heading px-3 text-lg font-bold tracking-wide">
          Admin
        </Link>
        <AdminNav />
        <div className="mt-auto flex flex-col gap-1">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:bg-black/5"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Tilbage til siden
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              className="flex w-full cursor-pointer items-center gap-2 rounded-xl bg-transparent px-3 py-2 text-left text-sm font-medium hover:bg-black/5"
            >
              <LogOut className="size-4" aria-hidden />
              Log ud
            </button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 flex-1 px-8 py-8">
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </div>
    </div>
  );
}
