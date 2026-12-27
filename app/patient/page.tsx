import Link from "next/link";
import { listDoctors } from "../../lib/clinic.ts";
import { requireRole } from "../../lib/session.ts";
import { showDay, showTime } from "../../lib/show.ts";

export default async function Find({ searchParams }: PageProps<"/patient">) {
  const { id, tz, today } = await requireRole("patient");
  const { specialty } = await searchParams;
  const doctors = await listDoctors(id);
  const specialties = [...new Set(doctors.map((doctor) => doctor.specialty))].sort();
  const chosen = specialties.find((item) => item === specialty);
  return (
    <>
      <h1>Find a doctor</h1>
      <nav aria-label="Specialty" className="mt-4 flex flex-wrap gap-2">
        {[undefined, ...specialties].map((item) => (
          <Link
            key={item ?? "All"}
            href={item ? `/patient?specialty=${encodeURIComponent(item)}` : "/patient"}
            aria-current={item === chosen ? "true" : undefined}
            className="chip text-soft aria-[current]:border-accent aria-[current]:bg-tint aria-[current]:text-accent"
          >
            {item ?? "All"}
          </Link>
        ))}
      </nav>
      <ul className="mt-3 md:grid md:grid-cols-2 md:gap-x-12">
        {doctors.filter((doctor) => !chosen || doctor.specialty === chosen).map((doctor) => (
          <li key={doctor.id} className="border-b border-line">
            <Link href={`/patient/doctors/${doctor.id}`} className="group block py-5">
              <h2>Dr. {doctor.name}</h2>
              <p className="text-soft">{doctor.specialty}, {doctor.years} years</p>
              <p className="text-soft">{doctor.address}</p>
              <p className="mt-2 flex justify-between gap-3 font-semibold text-accent">
                {doctor.next ? `Next: ${showDay(doctor.next, tz, today)}, ${showTime(doctor.next, tz)}` : "No free times this week"}
                <span className="whitespace-nowrap group-hover:underline">See times ›</span>
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
