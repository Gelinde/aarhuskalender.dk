"use client";

import { timeValue } from "@/components/admin/OpeningHoursFields";
import { WEEKDAYS, type WeeklySlot } from "@/lib/types";

export default function WeeklyFields({
  slots = [],
  namePrefix = "weekly",
}: {
  slots?: WeeklySlot[];
  namePrefix?: string;
}) {
  const byDay = new Map(slots.map((slot) => [slot.weekday, slot]));

  return (
    <div>
      <p className="mb-3 hidden text-sm font-medium sm:grid sm:grid-cols-[8.5rem_1fr_1fr] sm:gap-3">
        <span>Ugedag</span>
        <span>Start</span>
        <span>Slut</span>
      </p>
      <ul className="flex flex-col gap-element">
        {WEEKDAYS.map((day) => {
          const slot = byDay.get(day.weekday);
          return (
            <li
              key={day.weekday}
              className="grid items-center gap-3 sm:grid-cols-[8.5rem_1fr_1fr]"
            >
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name={`${namePrefix}_${day.weekday}`}
                  defaultChecked={Boolean(slot)}
                  className="size-4 accent-black"
                />
                <span className="text-sm font-medium">{day.label}</span>
              </label>
              <input
                type="time"
                name={`${namePrefix}_${day.weekday}_starts`}
                defaultValue={timeValue(slot?.starts)}
                className="admin-input py-2"
                aria-label={`${day.label} start`}
              />
              <input
                type="time"
                name={`${namePrefix}_${day.weekday}_ends`}
                defaultValue={timeValue(slot?.ends)}
                className="admin-input py-2"
                aria-label={`${day.label} slut`}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
