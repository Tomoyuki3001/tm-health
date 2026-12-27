"use client";

import { useState } from "react";
import { useSavedForm } from "../../../../components/useSavedForm.ts";
import { book } from "../../../actions.ts";

type Time = { at: string; label: string; morning: boolean };
type Props = { doctor: string; name: string; date: string; times: Time[] };

export function BookingForm({ doctor, name, date, times }: Props) {
  const { message, pending, onSubmit } = useSavedForm(book);
  const [at, setAt] = useState("");
  const [reason, setReason] = useState("");
  const chosen = times.find((time) => time.at === at);
  const groups = [
    { label: "Morning", times: times.filter(({ morning }) => morning) },
    { label: "Afternoon", times: times.filter(({ morning }) => !morning) },
  ];
  return (
    <form onSubmit={onSubmit} className="mt-6">
      <input type="hidden" name="doctor" value={doctor} />
      {groups.filter((group) => group.times.length).map((group) => (
        <fieldset key={group.label} className="mb-5">
          <legend className="mb-2 text-lg font-bold">{group.label}</legend>
          <div className="grid grid-cols-3 gap-2 md:grid-cols-4">
            {group.times.map((time) => (
              <label
                key={time.at}
                className="chip cursor-pointer has-checked:border-accent has-checked:bg-accent has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
              >
                <input type="radio" name="at" value={time.at} checked={at === time.at} onChange={() => setAt(time.at)} className="sr-only" />
                {time.label}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <label className="block text-lg font-bold" htmlFor="reason">Reason for your visit</label>
      <input
        id="reason"
        name="reason"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        required
        maxLength={200}
        autoComplete="off"
        placeholder="Such as a yearly checkup"
        className="mt-2 h-12 w-full rounded-lg border border-line bg-white px-3.5 text-base placeholder:text-soft"
      />
      {!pending && message && <p role="alert" className="mt-4 font-semibold text-[#a3301c]">{message}</p>}
      <button type="submit" disabled={pending || !chosen || !reason.trim()} className="btn mt-5 min-h-13 w-full text-lg">
        {chosen ? `Request ${date} at ${chosen.label}` : "Choose a time"}
      </button>
      <p className="mt-3 text-center text-sm text-soft">We’ll hold this time until Dr. {name.split(" ").at(-1)} answers.</p>
    </form>
  );
}
