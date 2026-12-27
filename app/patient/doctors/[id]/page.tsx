import Link from "next/link";
import { notFound } from "next/navigation";
import { getDoctor, listFreeTimes } from "../../../../lib/clinic.ts";
import { requireRole } from "../../../../lib/session.ts";
import { dayToDate, showDate, showTime } from "../../../../lib/show.ts";
import { BookingForm } from "./BookingForm.tsx";

export default async function Book({ params, searchParams }: PageProps<"/patient/doctors/[id]">) {
  const clinic = await requireRole("patient");
  const doctor = await getDoctor(clinic.id, (await params).id);
  if (!doctor) notFound();
  const days = await listFreeTimes(clinic.id, doctor.id);
  const wanted = (await searchParams).day;
  const chosen = days.find(({ day }) => day === wanted) ?? days.find(({ times }) => times.length) ?? days[0]!;
  const date = showDate(dayToDate(chosen.day), "UTC");
  return (
    <div className="max-w-xl">
      <Link href="/patient" className="-mt-2 inline-block py-2 font-semibold text-accent">‹ All doctors</Link>
      <h1 className="mt-1">Dr. {doctor.name}</h1>
      <p className="mt-1 text-soft">{doctor.specialty}, ${doctor.fee} per visit</p>
      <nav aria-label="Day" className="mt-5 grid grid-cols-7 gap-1.5 md:gap-2">
        {days.map(({ day, times }) => {
          const at = dayToDate(day);
          const name = at.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
          const box = "rounded-lg border py-2 text-center text-sm";
          const content = <>{name}<b className="block text-lg">{at.getUTCDate()}</b></>;
          return times.length ? (
            <Link
              key={day}
              href={`?day=${day}`}
              replace
              scroll={false}
              aria-current={day === chosen.day ? "date" : undefined}
              className={`${box} border-line bg-white aria-[current]:border-accent aria-[current]:bg-accent aria-[current]:text-white`}
            >
              {content}
            </Link>
          ) : (
            <span key={day} className={`${box} border-dashed border-line text-soft`}>
              {content}
              <span className="sr-only">No free times</span>
            </span>
          );
        })}
      </nav>
      {chosen.times.length ? (
        <BookingForm
          key={chosen.day}
          doctor={doctor.id}
          name={doctor.name}
          date={date}
          times={chosen.times.map((at) => ({
            at: at.toISOString(),
            label: showTime(at, clinic.tz),
            morning: at.toLocaleString("en-US", { hour: "numeric", timeZone: clinic.tz }).endsWith("AM"),
          }))}
        />
      ) : (
        <p className="mt-6 text-soft">Dr. {doctor.name} has no free times this week.</p>
      )}
    </div>
  );
}
