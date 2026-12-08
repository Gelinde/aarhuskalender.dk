"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import NewsletterSignup from "@/components/NewsletterSignup";

const links = [
  { href: "/aktiviteter", label: "Aktiviteter" },
  { href: "/events", label: "Events" },
  { href: "/oplevelser", label: "Oplevelser" },
  { href: "/restauranter", label: "Restauranter" },
  { href: "/sevaerdigheder", label: "Seværdigheder" },
];

function isCurrent(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Header({
  categories,
}: {
  categories: { slug: string; name: string }[];
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header fixed inset-x-0 top-0 z-50 bg-[#eb4e28]">
      <div className="container">
        <nav aria-label="Hovedmenu" className="flex h-[var(--header-height)] items-center gap-4">
          <button
            type="button"
            className="inline-flex size-11 cursor-pointer items-center justify-center text-white lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Luk menu" : "Åbn menu"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
          </button>

          <Link href="/" className="lg:mr-4" onClick={() => setOpen(false)}>
            <Image
              src="/logo.svg"
              alt="Aarhus Kalender"
              width={329}
              height={103}
              className="h-8 w-auto"
              priority
            />
          </Link>

          <ul className="hidden flex-1 items-center justify-center gap-6 lg:flex">
            {links.map((link) => {
              const current = isCurrent(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={current ? "page" : undefined}
                    className={`font-heading text-sm font-semibold tracking-wider text-white ${current ? "underline" : ""}`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <NewsletterSignup
            className="btn ml-auto max-lg:rounded-lg max-lg:px-3 max-lg:py-2 max-lg:text-xs"
            categories={categories}
            onOpen={() => setOpen(false)}
          />
        </nav>
      </div>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id="mobile-menu"
            key="mobile-menu"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-white/20 lg:hidden"
          >
            <ul className="container flex flex-col gap-1 py-4">
              {links.map((link) => {
                const current = isCurrent(pathname, link.href);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={current ? "page" : undefined}
                      className={`font-heading block py-1 text-2xl font-bold tracking-wide text-white ${current ? "underline" : ""}`}
                      onClick={() => setOpen(false)}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
