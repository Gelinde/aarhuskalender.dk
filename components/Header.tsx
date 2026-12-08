"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import NewsletterSignup from "@/components/NewsletterSignup";

const links = [
  { href: "/aktiviteter", label: "Aktiviteter" },
  { href: "/events", label: "Events" },
  { href: "/oplevelser", label: "Oplevelser" },
  { href: "/restauranter", label: "Restauranter" },
  { href: "/sevaerdigheder", label: "Seværdigheder" },
];

const PATH_CLOSED =
  "M0 0 L34 36 C40 45 48 48 60 48 H940 C952 48 960 45 966 36 L1000 0 Z";
const PATH_OPEN =
  "M0 0 L0 48 C0 48 0 48 0 48 H1000 C1000 48 1000 48 1000 48 L1000 0 Z";

const morphEase = [0.22, 1, 0.36, 1] as const;

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className="size-8">
      <path
        d="M2 5.5h20"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
      />
      <path
        d="M2 12h13"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
      />
      <path
        d="M2 18.5h17"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Header({
  categories,
}: {
  categories: { slug: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed top-0 right-[var(--page-frame)] left-[var(--page-frame)] z-50 2xl:top-[var(--page-frame)]">
      <div className="w-full 2xl:container">
        <div className="relative overflow-hidden bg-[#eb4e28] 2xl:bg-transparent">
          <svg
            aria-hidden
            className="absolute inset-0 hidden size-full text-[#eb4e28] 2xl:block"
            viewBox="0 0 1000 48"
            preserveAspectRatio="none"
          >
            <motion.path
              fill="currentColor"
              d={PATH_CLOSED}
              initial={false}
              animate={{ d: open ? PATH_OPEN : PATH_CLOSED }}
              transition={{
                duration: 0.4,
                ease: morphEase,
                delay: open ? 0 : 0.28,
              }}
            />
          </svg>

          <nav
            aria-label="Hovedmenu"
            className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-3 2xl:px-16 2xl:pt-3 2xl:pb-5"
          >
            <button
              type="button"
              className="inline-flex size-11 cursor-pointer items-center justify-center justify-self-start text-white lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Luk menu" : "Åbn menu"}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X className="size-8" strokeWidth={2.25} aria-hidden /> : <MenuIcon />}
            </button>

            <Link href="/" className="col-start-2 justify-self-center lg:col-start-1 lg:justify-self-start">
              <Image
                src="/logo.svg"
                alt="Aarhus Kalender"
                width={329}
                height={103}
                className="h-8 w-auto"
                priority
              />
            </Link>

            <ul className="hidden items-center justify-center gap-5 lg:flex">
              {links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="font-heading text-sm font-semibold tracking-wider text-white xl:text-base"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            <NewsletterSignup
              className="btn justify-self-end max-lg:rounded-lg max-lg:px-3 max-lg:py-2 max-lg:text-xs"
              categories={categories}
              onOpen={() => setOpen(false)}
            />
          </nav>

          <motion.div
            id="mobile-menu"
            initial={false}
            animate={{ height: open ? "auto" : 0 }}
            transition={{
              duration: 0.45,
              ease: morphEase,
            }}
            className="relative overflow-hidden lg:hidden"
          >
            <ul className="flex flex-col gap-1 px-4 pt-1 pb-6">
              {links.map((link, index) => (
                <motion.li
                  key={link.label}
                  initial={false}
                  animate={{ opacity: open ? 1 : 0, y: open ? 0 : -8 }}
                  transition={{
                    duration: 0.25,
                    ease: morphEase,
                    delay: open ? 0.1 + index * 0.05 : 0,
                  }}
                >
                  <Link
                    href={link.href}
                    className="font-heading block py-1 text-2xl font-bold tracking-wide text-white md:text-3xl"
                    onClick={() => setOpen(false)}
                  >
                    {link.label}
                  </Link>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </header>
  );
}
