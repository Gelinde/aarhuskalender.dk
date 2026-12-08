"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { subscribeNewsletter, updateNewsletterPreferences } from "@/app/(site)/actions";
import { FilterCheck, StaggerBlock, morphEase } from "@/components/FilterUi";

function toggleValue(values: string[], value: string) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function useDesktop() {
  const [desktop, setDesktop] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return desktop;
}

export default function NewsletterSignup({
  className,
  categories,
  onOpen,
}: {
  className?: string;
  categories: { slug: string; name: string }[];
  onOpen?: () => void;
}) {
  const desktop = useDesktop();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    inputRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) close();
    }

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, busy]);

  function close() {
    if (busy) return;
    setOpen(false);
    setError(null);
    setDone(false);
    setStep(1);
    setEmail("");
    setToken("");
    setInterests([]);
  }

  async function onEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await subscribeNewsletter(email);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setToken(result.token);
    setStep(2);
  }

  async function onPreferencesSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await updateNewsletterPreferences(email, interests, token);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDone(true);
  }

  function skipPreferences() {
    setDone(true);
  }

  const dialog = (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="newsletter-dialog"
          className={`fixed inset-0 z-[70] ${desktop ? "flex items-center justify-center p-4" : ""}`}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 1 }}
          transition={{ duration: 0.42 }}
        >
          <motion.button
            type="button"
            aria-label="Luk"
            className="absolute inset-0 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: morphEase }}
            onClick={close}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={desktop ? { opacity: 0, y: 12 } : { y: "100%" }}
            animate={desktop ? { opacity: 1, y: 0 } : { y: 0 }}
            exit={desktop ? { opacity: 0, y: 12 } : { y: "100%" }}
            transition={{ duration: desktop ? 0.25 : 0.45, ease: morphEase }}
            className={
              desktop
                ? "relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col rounded-3xl bg-background"
                : "absolute inset-x-0 bottom-0 flex max-h-[90dvh] flex-col rounded-t-3xl bg-background"
            }
          >
            <StaggerBlock index={0} enabled>
              <div className="flex shrink-0 flex-col items-center pt-2">
                {desktop ? null : (
                  <div className="h-1 w-10 rounded-full bg-black/20" aria-hidden />
                )}
                <div className={`flex w-full items-center justify-between px-5 pt-3 ${done ? "pb-5" : ""}`}>
                  <p id={titleId} className="font-heading text-xl font-bold tracking-wide">
                    Nyhedsbrev
                  </p>
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 text-sm font-medium"
                    onClick={close}
                  >
                    Luk
                    <X className="size-5" aria-hidden />
                  </button>
                </div>
                {done ? null : (
                  <p className="w-full px-5 pt-3 pb-5">
                    {step === 1
                      ? "Vær den første til at få besked, når der sker noget nyt i Aarhus"
                      : "Vælg de kategorier du vil høre om, så vi ikke sender alt."}
                  </p>
                )}
              </div>
            </StaggerBlock>

            <div className="flex min-h-0 flex-1 flex-col">
              {done ? (
                <p className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                  {interests.length > 0
                    ? "Du er tilmeldt. Vi skriver når der er noget inden for det, du har valgt."
                    : "Du er tilmeldt."}
                </p>
              ) : (
                <AnimatePresence mode="wait" initial={false}>
                  {step === 1 ? (
                    <motion.form
                      key="email"
                      onSubmit={onEmailSubmit}
                      className="flex flex-col gap-3 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.25, ease: morphEase }}
                    >
                      <div className="rounded-3xl bg-white px-6 py-5">
                        <label className="block">
                          <span className="mb-1.5 block text-sm font-medium">E-mail</span>
                          <input
                            ref={inputRef}
                            type="email"
                            name="email"
                            required
                            autoComplete="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="Din e-mail"
                            disabled={busy}
                            className="w-full rounded-2xl border-2 border-black/20 px-4 py-3 text-lg outline-none transition-colors duration-200 focus:border-black"
                          />
                        </label>
                      </div>

                      {error ? <p className="px-2 text-sm">{error}</p> : null}

                      <button
                        type="submit"
                        className="btn w-full rounded-2xl py-4 text-base"
                        disabled={busy}
                      >
                        {busy ? "Tilmelder…" : "Tilmeld"}
                      </button>
                    </motion.form>
                  ) : (
                    <motion.form
                      key="preferences"
                      onSubmit={onPreferencesSubmit}
                      className="flex min-h-0 flex-1 flex-col overflow-hidden"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.25, ease: morphEase }}
                    >
                      <div className="min-h-0 flex-1 overflow-y-auto px-4">
                        <div className="rounded-3xl bg-white">
                          <p className="px-6 pt-5 pb-2 font-heading text-xl font-bold tracking-wide">
                            Hvad vil du høre om?
                          </p>
                          <div className="flex flex-col px-3 pb-3">
                            {categories.map((category) => (
                              <FilterCheck
                                key={category.slug}
                                name="interests"
                                value={category.slug}
                                checked={interests.includes(category.slug)}
                                onCheckedChange={() =>
                                  setInterests(toggleValue(interests, category.slug))
                                }
                              >
                                {category.name}
                              </FilterCheck>
                            ))}
                          </div>
                        </div>
                        {error ? <p className="px-2 pt-3 text-sm">{error}</p> : null}
                      </div>

                      <div className="flex shrink-0 flex-col gap-2 bg-background px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                        <button
                          type="submit"
                          className="btn w-full rounded-2xl py-4 text-base"
                          disabled={busy}
                        >
                          {busy ? "Gemmer…" : "Gem valg"}
                        </button>
                        <button
                          type="button"
                          className="w-full py-2 text-sm font-medium"
                          disabled={busy}
                          onClick={skipPreferences}
                        >
                          Spring over
                        </button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              )}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => {
          onOpen?.();
          setOpen(true);
        }}
      >
        Nyhedsbrev
      </button>
      {mounted ? createPortal(dialog, document.body) : null}
    </>
  );
}
