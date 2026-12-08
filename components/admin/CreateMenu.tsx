"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, FileJson, Link2, PenLine, Plus, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type Ref } from "react";
import { useFormStatus } from "react-dom";
import JsonImportModal from "@/components/admin/JsonImportModal";
import { rankVenueMatches } from "@/lib/admin/venue-tags";
import type { Venue } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;

function Overlay({ onClose }: { onClose: () => void }) {
  const { pending } = useFormStatus();

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) onClose();
    }

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, pending]);

  return (
    <motion.button
      type="button"
      aria-label="Luk"
      className="absolute inset-0 bg-black/40"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease }}
      onClick={() => {
        if (!pending) onClose();
      }}
    />
  );
}

function Submit({ label, disabled = false }: { label: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn" disabled={pending || disabled}>
      {pending ? "Opretter…" : label}
    </button>
  );
}

function CloseButton({ onClose }: { onClose: () => void }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="button"
      className="inline-flex size-10 items-center justify-center rounded-xl hover:bg-black/5"
      aria-label="Luk"
      disabled={pending}
      onClick={() => {
        if (!pending) onClose();
      }}
    >
      <X className="size-5" aria-hidden />
    </button>
  );
}

function VenuePicker({ venues }: { venues: Venue[] }) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const matches = useMemo(() => {
    if (!query.trim()) return [];
    return rankVenueMatches(venues, query).slice(0, 24);
  }, [query, venues]);

  function toggleVenue(venueId: string) {
    setSelected((current) =>
      current.includes(venueId)
        ? current.filter((id) => id !== venueId)
        : [...current, venueId],
    );
  }

  useEffect(() => {
    if (!open) return;

    function onPointer(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    window.addEventListener("pointerdown", onPointer);
    return () => window.removeEventListener("pointerdown", onPointer);
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <span className="mb-1.5 block text-sm font-medium">Steder</span>
      {selected.map((id) => (
        <input key={id} type="hidden" name="venue_id" value={id} />
      ))}
      <input
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Søg navn, adresse eller tag"
        className="admin-input"
      />
      {open && query.trim() ? (
        <ul
          id={listId}
          role="listbox"
          className="mt-2 max-h-72 overflow-y-auto rounded-2xl bg-white p-1.5 ring-1 ring-inset ring-black/10"
        >
          {matches.length === 0 ? (
            <li className="px-3 py-2.5 text-sm">Ingen steder matcher.</li>
          ) : (
            matches.map((venue) => {
              const isSelected = selected.includes(venue.id);
              const meta = [venue.address, ...(venue.tags ?? []).map((tag) => tag.name)].filter(
                Boolean,
              );
              return (
                <li key={venue.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`flex w-full items-start gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-black/5 ${
                      isSelected ? "bg-black/5" : ""
                    }`}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => toggleVenue(venue.id)}
                  >
                    <span
                      className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md ring-1 ring-inset ring-black/15 ${
                        isSelected ? "bg-black text-white ring-black" : ""
                      }`}
                      aria-hidden
                    >
                      {isSelected ? <Check className="size-3.5" strokeWidth={2.5} /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{venue.name}</span>
                      {meta.length > 0 ? (
                        <span className="block truncate text-sm">{meta.join(" · ")}</span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      ) : null}
    </div>
  );
}

const MAX_PROMPTS = 10;

type PromptRow = { id: number; text: string };

function PromptFields({
  rows,
  inputRef,
  onChange,
  onAdd,
  onRemove,
  onPasteBlocks,
}: {
  rows: PromptRow[];
  inputRef: Ref<HTMLTextAreaElement>;
  onChange: (id: number, text: string) => void;
  onAdd: () => void;
  onRemove: (id: number) => void;
  onPasteBlocks: (index: number, blocks: string[]) => void;
}) {
  const { pending } = useFormStatus();
  const multiple = rows.length > 1;
  const previousCount = useRef(rows.length);

  useEffect(() => {
    if (rows.length === previousCount.current + 1) {
      const last = rows[rows.length - 1];
      document.getElementById(`ai-prompt-${last.id}`)?.focus();
    }
    previousCount.current = rows.length;
  }, [rows]);

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium">
        {multiple ? "Beskrivelser" : "Beskrivelse"}
      </span>
      <span className="mb-3 block text-sm">
        Hver beskrivelse bliver sin egen kladde, op til 10. Indsæt flere med en tom linje imellem.
      </span>
      <div className="flex flex-col gap-3">
        {rows.map((row, index) => (
          <div key={row.id} className="flex items-start gap-2">
            <textarea
              ref={index === 0 ? inputRef : undefined}
              id={`ai-prompt-${row.id}`}
              name="prompt"
              value={row.text}
              required={rows.length === 1}
              rows={multiple ? 3 : 4}
              maxLength={2000}
              disabled={pending}
              placeholder={
                index === 0
                  ? 'Fx opret "Spil shuffleboard på en af byens barer"'
                  : "Beskriv den næste aktivitet"
              }
              aria-label={multiple ? `Beskrivelse ${index + 1}` : "Beskrivelse"}
              className={`admin-input min-w-0 flex-1 resize-y ${multiple ? "min-h-20" : "min-h-28"}`}
              onChange={(event) => onChange(row.id, event.target.value)}
              onPaste={(event) => {
                const blocks = event.clipboardData
                  .getData("text")
                  .split(/\n\s*\n/)
                  .map((part) => part.trim())
                  .filter(Boolean);
                if (blocks.length < 2) return;
                event.preventDefault();
                onPasteBlocks(index, blocks);
              }}
            />
            {multiple ? (
              <button
                type="button"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl hover:bg-black/5"
                aria-label={`Fjern beskrivelse ${index + 1}`}
                disabled={pending}
                onClick={() => onRemove(row.id)}
              >
                <X className="size-4" aria-hidden />
              </button>
            ) : null}
          </div>
        ))}
        {rows.length < MAX_PROMPTS ? (
          <button
            type="button"
            className="inline-flex items-center gap-2 self-start text-sm underline disabled:opacity-50"
            disabled={pending}
            onClick={onAdd}
          >
            <Plus className="size-4" aria-hidden />
            Tilføj beskrivelse
          </button>
        ) : null}
      </div>
    </div>
  );
}

export default function CreateMenu({
  label,
  manualHref,
  action,
  submitLabel,
  extraPrompt,
  promptAction,
  venues = [],
  jsonExample,
  jsonImportMany,
  jsonRedirectTo,
  jsonDescription,
}: {
  label: string;
  manualHref: string;
  action: (formData: FormData) => void | Promise<void>;
  submitLabel: string;
  extraPrompt?: boolean;
  promptAction?: (formData: FormData) => void | Promise<void>;
  venues?: Venue[];
  jsonExample?: string;
  jsonImportMany?: (items: Record<string, unknown>[]) => Promise<{ count: number; href?: string }>;
  jsonRedirectTo?: string;
  jsonDescription?: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [promptOpen, setPromptOpen] = useState(false);
  const [jsonOpen, setJsonOpen] = useState(false);
  const [promptRows, setPromptRows] = useState<PromptRow[]>([{ id: 1, text: "" }]);
  const menuRef = useRef<HTMLDivElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const promptInputRef = useRef<HTMLTextAreaElement>(null);
  const promptRowId = useRef(1);
  const promptCount = promptRows.reduce((count, row) => count + (row.text.trim() ? 1 : 0), 0);
  const urlTitleId = useId();
  const promptTitleId = useId();
  const hasPromptFlow = Boolean(promptAction);

  useEffect(() => {
    if (!menuOpen) return;

    function onPointer(event: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (urlOpen) urlInputRef.current?.focus();
  }, [urlOpen]);

  useEffect(() => {
    if (promptOpen) promptInputRef.current?.focus();
  }, [promptOpen]);

  function openPrompts() {
    promptRowId.current = 1;
    setPromptRows([{ id: 1, text: "" }]);
    setMenuOpen(false);
    setPromptOpen(true);
  }

  function updatePromptRow(id: number, text: string) {
    setPromptRows((current) => current.map((row) => (row.id === id ? { ...row, text } : row)));
  }

  function addPromptRow() {
    if (promptRows.length >= MAX_PROMPTS) return;
    promptRowId.current += 1;
    const id = promptRowId.current;
    setPromptRows((current) => [...current, { id, text: "" }]);
  }

  function removePromptRow(id: number) {
    setPromptRows((current) => {
      const next = current.filter((row) => row.id !== id);
      return next.length > 0 ? next : current;
    });
  }

  function pastePromptBlocks(index: number, blocks: string[]) {
    const head = promptRows.slice(0, index);
    const room = MAX_PROMPTS - head.length;
    const added = blocks.slice(0, room).map((text) => {
      promptRowId.current += 1;
      return { id: promptRowId.current, text: text.slice(0, 2000) };
    });
    if (added.length === 0) return;
    setPromptRows([...head, ...added]);
  }

  return (
    <>
      <div ref={menuRef} className="relative">
        <button
          type="button"
          className="btn gap-2"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={() => setMenuOpen((value) => !value)}
        >
          {label}
          <ChevronDown className="size-4" aria-hidden />
        </button>
        <AnimatePresence>
          {menuOpen ? (
            <motion.div
              role="menu"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.18, ease }}
              className="absolute right-0 z-20 mt-2 min-w-56 rounded-2xl bg-white p-1.5 shadow-lg"
            >
              {hasPromptFlow ? (
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-black/5"
                  onClick={openPrompts}
                >
                  <Sparkles className="size-4" aria-hidden />
                  Opret med AI
                </button>
              ) : null}
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-black/5"
                onClick={() => {
                  setMenuOpen(false);
                  setUrlOpen(true);
                }}
              >
                {hasPromptFlow ? (
                  <Link2 className="size-4" aria-hidden />
                ) : (
                  <Sparkles className="size-4" aria-hidden />
                )}
                {hasPromptFlow ? "Importer fra URL med AI" : "Opret med AI"}
              </button>
              <Link
                href={manualHref}
                role="menuitem"
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-black/5"
                onClick={() => setMenuOpen(false)}
              >
                <PenLine className="size-4" aria-hidden />
                Opret manuel
              </Link>
              {jsonExample && jsonImportMany ? (
                <button
                  type="button"
                  role="menuitem"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-black/5"
                  onClick={() => {
                    setMenuOpen(false);
                    setJsonOpen(true);
                  }}
                >
                  <FileJson className="size-4" aria-hidden />
                  Importér JSON
                </button>
              ) : null}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {urlOpen ? (
          <form
            action={action}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          >
            <Overlay onClose={() => setUrlOpen(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={urlTitleId}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.25, ease }}
              className="relative z-10 w-full max-w-lg rounded-2xl bg-white p-6"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <p id={urlTitleId} className="font-heading text-lg font-bold tracking-wide">
                  {hasPromptFlow ? "Importer fra URL med AI" : "Opret med AI"}
                </p>
                <CloseButton onClose={() => setUrlOpen(false)} />
              </div>
              <div className="flex flex-col gap-4">
                <input
                  ref={urlInputRef}
                  type="text"
                  name="url"
                  required
                  inputMode="url"
                  placeholder="Indsæt link"
                  className="admin-input"
                />
                {extraPrompt ? (
                  <textarea
                    name="prompt"
                    rows={3}
                    maxLength={2000}
                    placeholder="Valgfri ekstra info, fx kun quizzen eller skriv til familier"
                    className="admin-input min-h-24 resize-y"
                  />
                ) : null}
                <Submit label={submitLabel} />
              </div>
            </motion.div>
          </form>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {promptOpen && promptAction ? (
          <form
            action={promptAction}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          >
            <Overlay onClose={() => setPromptOpen(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={promptTitleId}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.25, ease }}
              className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white p-6"
            >
              <div className="mb-4 flex shrink-0 items-start justify-between gap-3">
                <p id={promptTitleId} className="font-heading text-lg font-bold tracking-wide">
                  Opret med AI
                </p>
                <CloseButton onClose={() => setPromptOpen(false)} />
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="flex flex-col gap-4 pb-4">
                  <PromptFields
                    rows={promptRows}
                    inputRef={promptInputRef}
                    onChange={updatePromptRow}
                    onAdd={addPromptRow}
                    onRemove={removePromptRow}
                    onPasteBlocks={pastePromptBlocks}
                  />
                  <VenuePicker venues={venues} />
                  {promptCount > 1 ? (
                    <span className="block text-sm">Stederne knyttes til alle kladderne.</span>
                  ) : null}
                </div>
              </div>
              <div className="shrink-0 pt-4">
                <Submit
                  label={promptCount > 1 ? `Opret ${promptCount} kladder` : "Opret kladde"}
                  disabled={promptCount === 0}
                />
              </div>
            </motion.div>
          </form>
        ) : null}
      </AnimatePresence>

      {jsonExample && jsonImportMany ? (
        <JsonImportModal
          example={jsonExample}
          importMany={jsonImportMany}
          importAll
          redirectTo={jsonRedirectTo}
          description={jsonDescription}
          open={jsonOpen}
          onOpenChange={setJsonOpen}
          hideTrigger
        />
      ) : null}
    </>
  );
}
