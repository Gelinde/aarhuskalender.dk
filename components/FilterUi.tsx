"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, SlidersHorizontal, X } from "lucide-react";

export const morphEase = [0.22, 1, 0.36, 1] as const;

export function StaggerBlock({
  index,
  enabled,
  children,
}: {
  index: number;
  enabled?: boolean;
  children: ReactNode;
}) {
  if (!enabled) return children;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.25,
        ease: morphEase,
        delay: 0.1 + index * 0.05,
      }}
    >
      {children}
    </motion.div>
  );
}

const checkRowClass =
  "flex cursor-pointer items-center gap-4 rounded-2xl px-3 py-3 transition-colors duration-200 hover:bg-black/5 has-[:checked]:bg-black/5";

function CheckMark({ checked }: { checked?: boolean }) {
  return (
    <span
      className={`relative inline-flex size-6 shrink-0 items-center justify-center rounded-lg border-2 transition-colors duration-200 ${
        checked ? "border-black bg-black" : "border-black/20"
      }`}
    >
      <Check
        className={`size-3.5 text-white transition-opacity duration-200 ${
          checked ? "opacity-100" : "opacity-0"
        }`}
        strokeWidth={3}
        aria-hidden
      />
    </span>
  );
}

export function FilterCheck({
  name,
  value,
  checked,
  href,
  onCheckedChange,
  children,
}: {
  name: string;
  value: string;
  checked?: boolean;
  href?: string;
  onCheckedChange?: (checked: boolean) => void;
  children: ReactNode;
}) {
  if (href) {
    return (
      <Link
        href={href}
        scroll={false}
        aria-current={checked ? "page" : undefined}
        className={`${checkRowClass} ${checked ? "bg-black/5" : ""}`}
      >
        <CheckMark checked={checked} />
        <span className="text-lg">{children}</span>
      </Link>
    );
  }

  return (
    <label className={checkRowClass}>
      <span className="relative inline-flex size-6 shrink-0">
        <input
          type="checkbox"
          name={name}
          value={value}
          checked={checked}
          onChange={
            onCheckedChange
              ? (event) => onCheckedChange(event.target.checked)
              : undefined
          }
          className="peer size-6 cursor-pointer appearance-none rounded-lg border-2 border-black/20 transition-colors duration-200 checked:border-black checked:bg-black"
        />
        <Check
          className="pointer-events-none absolute inset-0 m-auto size-3.5 text-white opacity-0 transition-opacity duration-200 peer-checked:opacity-100"
          strokeWidth={3}
          aria-hidden
        />
      </span>
      <span className="text-lg">{children}</span>
    </label>
  );
}

export function FilterBox({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <div className="rounded-3xl bg-white">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-6 py-5"
      >
        <span className="font-heading text-xl font-bold tracking-wide">{title}</span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="flex"
        >
          <ChevronDown className="size-5" aria-hidden />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={contentId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-6">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function FilterDrawer({
  children,
}: {
  children: (stagger: boolean) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="btn w-full gap-3 rounded-2xl bg-black py-4 text-base text-white hover:bg-black/80 lg:hidden"
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal className="size-6" strokeWidth={2.25} aria-hidden />
        Filtrer
      </button>

      <div className="hidden lg:block">{children(false)}</div>

      <AnimatePresence>
        {open ? (
          <motion.div
            key="filter-drawer"
            className="fixed inset-0 z-[70] lg:hidden"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 1 }}
            transition={{ duration: 0.42 }}
          >
            <motion.button
              type="button"
              aria-label="Luk filtre"
              className="absolute inset-0 bg-black/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: morphEase }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.45, ease: morphEase }}
              className="absolute inset-x-0 bottom-0 flex max-h-[90dvh] flex-col rounded-t-3xl bg-background"
            >
              <StaggerBlock index={0} enabled>
                <div className="flex shrink-0 flex-col items-center pt-2">
                  <div className="h-1 w-10 rounded-full bg-black/20" aria-hidden />
                  <div className="flex w-full items-center justify-between px-5 pt-3 pb-5">
                    <p id={titleId} className="font-heading text-xl font-bold tracking-wide">
                      Filtre
                    </p>
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 text-sm font-medium"
                      onClick={() => setOpen(false)}
                    >
                      Luk filter
                      <X className="size-5" aria-hidden />
                    </button>
                  </div>
                </div>
              </StaggerBlock>
              <div className="min-h-0 overflow-y-auto px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                {children(true)}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
