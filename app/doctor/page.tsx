import Link from "next/link";
import { Requests } from "../../components/Requests.tsx";
import { listRequests, listToday } from "../../lib/clinic.ts";
import { requireRole } from "../../lib/session.ts";
import { showDate, showTime } from "../../lib/show.ts";

const HALF_HOUR = 30 * 60_000;

export default async function Today() {
  const { id, tz, today } = await requireRole("doctor");
  const [times, requests] = await Promise.all([listToday(id), listRequests(id)]);
  const now = Date.now();
  const count = times.filter(({ appointment }) => appointment?.status === "approved").length;
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
      <div>
        <h1>{showDate(new Date(), tz)}</h1>
        <p className="mt-1 text-soft">{count} {count === 1 ? "appointment" : "appointments"} today</p>
        {requests.length > 0 && (
          <Link href="/doctor/requests" className="mt-4 flex justify-between gap-4 rounded-lg bg-tint px-4 py-3 font-bold lg:hidden">
            {requests.length} {requests.length === 1 ? "request" : "requests"} to answer
            <span className="text-accent">Answer ›</span>
          </Link>
        )}
        {times.length === 0 && <p className="mt-5">You’re off today.</p>}
        <ol className="mt-5">
          {times.map(({ at, appointment }) => {
            const start = at.getTime();
            const past = start + HALF_HOUR <= now;
            const current = start <= now && !past;
            const requested = appointment?.status === "requested";
            const label = requested ? (start <= now ? "Not answered" : "Requested") : current ? "Now" : past ? "Done" : "";
            return (
              <li key={start} className="grid min-h-14 grid-cols-[5.25rem_minmax(0,1fr)] border-t border-line">
                <time dateTime={at.toISOString()} className="pt-3 text-[0.9375rem] text-soft">{showTime(at, tz)}</time>
                {appointment ? (
                  <div
                    className={`my-1.5 flex items-center justify-between gap-3 rounded-lg px-3.5 py-2 ${
                      requested ? "border border-dashed border-accent bg-white" : current ? "bg-accent text-white" : "bg-tint"
                    }`}
                  >
                    <p className="min-w-0 leading-snug wrap-anywhere"><b>{appointment.patient}</b><br /><span className="text-sm">{appointment.reason}</span></p>
                    <b className="text-sm whitespace-nowrap">{label}</b>
                  </div>
                ) : (
                  <p className="px-3.5 pt-3 text-soft">{past ? "" : "Open"}</p>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <section className="hidden lg:block">
        <h2 className="mt-1.5 text-xl">Requests to answer</h2>
        <Requests requests={requests} tz={tz} today={today} />
      </section>
    </div>
  );
}
