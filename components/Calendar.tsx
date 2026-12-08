"use client";

import { useMemo, useState } from "react";
import CalendarItemCard from "@/components/CalendarItemCard";
import type { Event } from "@/lib/events";

type Tab = "today" | "tomorrow" | "week" | "month" | "pick";

const tabs: { id: Tab; label: string }[] = [
  { id: "today", label: "I dag" },
  { id: "tomorrow", label: "I morgen" },
  { id: "week", label: "Denne uge" },
  { id: "month", label: "Denne måned" },
  { id: "pick", label: "Vælg dato" },
];

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function startOfWeek(date: Date) {
  const weekday = date.getDay();
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
  return addDays(startOfDay(date), mondayOffset);
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function parseLocalDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isOnDay(event: Event, day: Date) {
  return parseLocalDate(event.startsAt).getTime() === startOfDay(day).getTime();
}

function isInRange(event: Event, from: Date, until: Date) {
  const day = parseLocalDate(event.startsAt).getTime();
  return day >= from.getTime() && day < until.getTime();
}

export default function Calendar({ events }: { events: Event[] }) {
  const [tab, setTab] = useState<Tab>("today");
  const [picked, setPicked] = useState(toInputValue(new Date()));

  const filtered = useMemo(() => {
    const today = startOfDay(new Date());

    if (tab === "today") return events.filter((event) => isOnDay(event, today));
    if (tab === "tomorrow") return events.filter((event) => isOnDay(event, addDays(today, 1)));
    if (tab === "week") {
      const weekStart = startOfWeek(today);
      return events.filter((event) => isInRange(event, weekStart, addDays(weekStart, 7)));
    }
    if (tab === "month") {
      return events.filter((event) =>
        isInRange(event, startOfMonth(today), new Date(today.getFullYear(), today.getMonth() + 1, 1)),
      );
    }

    return picked ? events.filter((event) => isOnDay(event, parseLocalDate(picked))) : [];
  }, [events, tab, picked]);

  return (
    <div>
      <div role="tablist" aria-label="Periode" className="flex flex-wrap gap-2">
        {tabs.map((item) => {
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(item.id)}
              className={
                selected
                  ? "btn"
                  : "btn bg-transparent ring-1 ring-inset ring-current hover:bg-black/5"
              }
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "pick" ? (
        <label className="mt-6 block max-w-xs">
          <span className="sr-only">Vælg dato</span>
          <input
            type="date"
            value={picked}
            onChange={(event) => setPicked(event.target.value)}
            className="w-full rounded-2xl border-2 border-black/20 bg-white px-4 py-3 text-lg outline-none transition-colors duration-200 focus:border-black"
          />
        </label>
      ) : null}

      {filtered.length > 0 ? (
        <ul className="mt-10 grid gap-element sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((event) => (
            <li key={event.id}>
              <CalendarItemCard event={event} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-10">Ingen aktiviteter i denne periode.</p>
      )}
    </div>
  );
}
