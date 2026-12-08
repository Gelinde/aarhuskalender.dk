"use client";

import { Copy } from "lucide-react";
import { useRef, useState } from "react";
import { WEEKDAYS, type OpeningHour } from "@/lib/types";

export function timeValue(value: string | null | undefined) {
  if (!value) return "";
  return value.slice(0, 5);
}

export default function OpeningHoursFields({
  hours = [],
  onUseVenueHours,
  canUseVenueHours,
  venueHoursHint,
  showLegend = true,
}: {
  hours?: OpeningHour[];
  onUseVenueHours?: () => void;
  canUseVenueHours?: boolean;
  venueHoursHint?: string | null;
  showLegend?: boolean;
}) {
  const rootRef = useRef<HTMLFieldSetElement>(null);
  const [allOpens, setAllOpens] = useState("");
  const [allCloses, setAllCloses] = useState("");
  const byDay = new Map(hours.map((hour) => [hour.weekday, hour]));

  function applyAllDays(opens: string, closes: string) {
    if (!opens || !closes || !rootRef.current) return;

    for (const day of WEEKDAYS) {
      const openField = rootRef.current.querySelector<HTMLInputElement>(
        `input[name="hours_${day.weekday}_opens"]`,
      );
      const closeField = rootRef.current.querySelector<HTMLInputElement>(
        `input[name="hours_${day.weekday}_closes"]`,
      );
      const closed = rootRef.current.querySelector<HTMLInputElement>(
        `input[name="hours_${day.weekday}_closed"]`,
      );
      if (openField) openField.value = opens;
      if (closeField) closeField.value = closes;
      if (closed) closed.checked = false;
    }
  }

  const copyAction =
    onUseVenueHours && canUseVenueHours ? (
      <button
        type="button"
        className="inline-flex items-center gap-1.5 font-normal hover:underline"
        onClick={onUseVenueHours}
      >
        <Copy className="size-4" aria-hidden />
        Brug stedets tider
      </button>
    ) : null;

  return (
    <fieldset ref={rootRef}>
      {showLegend ? (
        <legend className="mb-3 w-full text-sm font-medium">
          <span className="flex flex-wrap items-center justify-between gap-3">
            Åbningstider
            {copyAction}
          </span>
        </legend>
      ) : copyAction ? (
        <div className="mb-4 flex justify-end">{copyAction}</div>
      ) : null}
      {venueHoursHint ? <p className="mb-3 text-sm">{venueHoursHint}</p> : null}
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Alle dage, åbner</span>
          <input
            type="time"
            value={allOpens}
            onChange={(event) => {
              const value = event.target.value;
              setAllOpens(value);
              applyAllDays(value, allCloses);
            }}
            className="admin-input py-2"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Alle dage, lukker</span>
          <input
            type="time"
            value={allCloses}
            onChange={(event) => {
              const value = event.target.value;
              setAllCloses(value);
              applyAllDays(allOpens, value);
            }}
            className="admin-input py-2"
          />
        </label>
      </div>
      <ul className="flex flex-col gap-element">
        {WEEKDAYS.map((day) => {
          const hour = byDay.get(day.weekday);
          return (
            <li key={day.weekday} className="grid items-center gap-3 sm:grid-cols-[7rem_1fr_1fr_auto]">
              <p className="text-sm font-medium">{day.label}</p>
              <input
                type="time"
                name={`hours_${day.weekday}_opens`}
                defaultValue={timeValue(hour?.opens)}
                className="admin-input py-2"
                aria-label={`${day.label} åbner`}
              />
              <input
                type="time"
                name={`hours_${day.weekday}_closes`}
                defaultValue={timeValue(hour?.closes)}
                className="admin-input py-2"
                aria-label={`${day.label} lukker`}
              />
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name={`hours_${day.weekday}_closed`}
                  defaultChecked={hour?.is_closed}
                  className="size-4 accent-black"
                />
                <span className="text-sm">Lukket</span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
