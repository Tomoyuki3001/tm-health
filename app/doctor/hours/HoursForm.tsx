"use client";

import { useState } from "react";
import { useSavedForm } from "../../../components/useSavedForm.ts";
import { setHours } from "../../actions.ts";

const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const times = Array.from({ length: 25 }, (_, i) => {
  const hour = 7 + Math.floor(i / 2);
  const minute = i % 2 ? "30" : "00";
  return { value: `${String(hour).padStart(2, "0")}:${minute}`, label: `${hour % 12 || 12}:${minute} ${hour < 12 ? "AM" : "PM"}` };
});

export function HoursForm(saved: { opens: string; closes: string; days: number[] }) {
  const { message, pending, onSubmit } = useSavedForm(setHours);
  const [hours, setHoursState] = useState(saved);
  const select = (key: "opens" | "closes", label: string) => (
    <label className="font-bold">
      {label}
      <select
        name={key}
        value={hours[key]}
        onChange={(event) => setHoursState({ ...hours, [key]: event.target.value })}
        className="mt-2 block h-12 w-full rounded-lg border border-line bg-white px-3 text-base font-normal"
      >
        {times.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
      </select>
    </label>
  );
  return (
    <form onSubmit={onSubmit} className="mt-6">
      <fieldset>
        <legend className="mb-2 font-bold">Days</legend>
        <div className="grid grid-cols-4 gap-2 md:grid-cols-7">
          {names.map((name, i) => (
            <label key={name} className="chip cursor-pointer px-0 text-soft has-checked:border-accent has-checked:bg-tint has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-accent">
              <input
                type="checkbox"
                name="days"
                value={i + 1}
                checked={hours.days.includes(i + 1)}
                onChange={(event) =>
                  setHoursState({ ...hours, days: event.target.checked ? [...hours.days, i + 1] : hours.days.filter((day) => day !== i + 1) })
                }
                className="sr-only"
              />
              {name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-5 grid grid-cols-2 gap-4">
        {select("opens", "From")}
        {select("closes", "To")}
      </div>
      <button type="submit" disabled={pending} className="btn mt-6 min-h-13 w-full text-lg">Save my hours</button>
      <p role="status" className="mt-3 font-semibold">{!pending && message}</p>
    </form>
  );
}
