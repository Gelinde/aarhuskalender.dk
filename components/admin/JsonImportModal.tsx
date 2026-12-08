"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { fillFormFields, parseJsonItems } from "@/lib/admin/json-import";

const ease = [0.22, 1, 0.36, 1] as const;

export default function JsonImportModal({
  formId,
  example,
  parse,
  importMany,
  importAll = false,
  redirectTo,
  description = "Indsæt et objekt for at udfylde formularen, eller et array for at oprette flere på én gang.",
  open: openProp,
  onOpenChange,
  hideTrigger = false,
}: {
  formId?: string;
  example: string;
  parse?: (item: Record<string, unknown>) => Record<string, string>;
  importMany?: (items: Record<string, unknown>[]) => Promise<{ count: number; href?: string }>;
  importAll?: boolean;
  redirectTo?: string;
  description?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
}) {
  const router = useRouter();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = openProp ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;
  const [json, setJson] = useState(example);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const titleId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;

    textareaRef.current?.focus();
    textareaRef.current?.select();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) setOpen(false);
    }

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, busy]);

  async function apply() {
    try {
      setBusy(true);
      const items = parseJsonItems(json);

      if (importAll || items.length > 1) {
        if (!importMany) throw new Error("Denne formular kan kun udfyldes med ét objekt");
        const result = await importMany(items);
        setMessage(null);
        setOpen(false);
        if (result.href || redirectTo) {
          router.push(result.href ?? redirectTo ?? "/spisebordet");
          router.refresh();
        } else {
          setMessage(`${result.count} poster oprettet`);
        }
        return;
      }

      const form = formId ? document.getElementById(formId) : null;
      if (!(form instanceof HTMLFormElement)) {
        throw new Error("Formularen blev ikke fundet");
      }
      if (!parse) throw new Error("Denne formular kan kun importeres som JSON");

      const count = fillFormFields(form, parse(items[0]));
      if (count === 0) throw new Error("Ingen kendte felter i JSON");

      const detail = { item: items[0], tasks: [] as Promise<void>[] };
      form.dispatchEvent(new CustomEvent("jsonimport", { detail }));
      await Promise.all(detail.tasks);

      setMessage(null);
      setOpen(false);
    } catch (error) {
      setMessage(
        error instanceof SyntaxError
          ? "Ugyldig JSON"
          : error instanceof Error
            ? error.message
            : "Ugyldig JSON",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {hideTrigger ? null : (
        <button type="button" className="btn" onClick={() => setOpen(true)}>
          Importér JSON
        </button>
      )}

      <AnimatePresence>
        {open ? (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.button
              type="button"
              aria-label="Luk"
              className="absolute inset-0 bg-black/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease }}
              onClick={() => {
                if (!busy) setOpen(false);
              }}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.25, ease }}
              className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col rounded-2xl bg-white p-6"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <p id={titleId} className="font-heading text-lg font-bold tracking-wide">
                    Importér JSON
                  </p>
                  <p className="mt-1 text-sm">{description}</p>
                </div>
                <button
                  type="button"
                  className="inline-flex size-10 items-center justify-center rounded-xl hover:bg-black/5"
                  aria-label="Luk"
                  onClick={() => {
                    if (!busy) setOpen(false);
                  }}
                >
                  <X className="size-5" aria-hidden />
                </button>
              </div>

              <textarea
                ref={textareaRef}
                value={json}
                onChange={(event) => setJson(event.target.value)}
                rows={16}
                spellCheck={false}
                disabled={busy}
                className="admin-input min-h-0 flex-1 font-mono text-sm"
              />

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button type="button" className="btn" onClick={apply} disabled={busy}>
                  {busy ? "Importerer…" : "Importér"}
                </button>
                <button
                  type="button"
                  className="btn bg-transparent ring-1 ring-inset ring-current hover:bg-black/5"
                  onClick={() => void navigator.clipboard.writeText(json)}
                  disabled={busy}
                >
                  Kopiér
                </button>
                <button
                  type="button"
                  className="btn bg-transparent ring-1 ring-inset ring-current hover:bg-black/5"
                  onClick={() => {
                    setJson(example);
                    setMessage(null);
                    requestAnimationFrame(() => textareaRef.current?.select());
                  }}
                  disabled={busy}
                >
                  Skabelon
                </button>
                {message ? <p className="text-sm">{message}</p> : null}
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
