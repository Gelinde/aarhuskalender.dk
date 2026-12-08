"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { parseSeoSections, type SeoSection } from "@/lib/public/category-copy";

export default function SeoSectionsField({
  name,
  defaultValue = "",
}: {
  name: string;
  defaultValue?: string;
}) {
  const [sections, setSections] = useState<SeoSection[]>(() => {
    const parsed = parseSeoSections(defaultValue);
    return parsed.length > 0 ? parsed : [
      { title: "", text: "" },
      { title: "", text: "" },
      { title: "", text: "" },
    ];
  });

  function update(index: number, patch: Partial<SeoSection>) {
    setSections((current) =>
      current.map((section, i) => (i === index ? { ...section, ...patch } : section)),
    );
  }

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium">Lang beskrivelse</span>
      <span className="mb-3 block text-sm">
        Hvert afsnit bliver en overskrift og en brødtekst i SEO-feltet nederst på siden. Brug
        [COUNT] for antal aktiviteter.
      </span>
      <input type="hidden" name={name} value={JSON.stringify(sections)} />
      <div className="flex flex-col gap-5">
        {sections.map((section, index) => (
          <div key={index} className="flex flex-col gap-3 rounded-2xl bg-black/5 p-4">
            <div className="flex items-start gap-2">
              <input
                className="admin-input"
                value={section.title}
                onChange={(event) => update(index, { title: event.target.value })}
                placeholder="Overskrift"
                aria-label={`Afsnit ${index + 1} overskrift`}
              />
              <button
                type="button"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl hover:bg-black/5"
                aria-label="Fjern afsnit"
                onClick={() =>
                  setSections((current) =>
                    current.length === 1
                      ? [{ title: "", text: "" }]
                      : current.filter((_, i) => i !== index),
                  )
                }
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <textarea
              rows={4}
              className="admin-input"
              value={section.text}
              onChange={(event) => update(index, { text: event.target.value })}
              placeholder="Tekst"
              aria-label={`Afsnit ${index + 1} tekst`}
            />
          </div>
        ))}
        <button
          type="button"
          className="inline-flex items-center gap-2 self-start text-sm underline"
          onClick={() => setSections((current) => [...current, { title: "", text: "" }])}
        >
          <Plus className="size-4" aria-hidden />
          Tilføj afsnit
        </button>
      </div>
    </div>
  );
}
