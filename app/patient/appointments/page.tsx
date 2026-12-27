import { Submit } from "../../../components/Submit.tsx";
import { type Appointment, listMine } from "../../../lib/clinic.ts";
import { requireRole } from "../../../lib/session.ts";
import { showDate, showTime } from "../../../lib/show.ts";
import { cancel } from "../../actions.ts";

const words = { requested: "Waiting for an answer", approved: "Confirmed", declined: "Declined", canceled: "Canceled" };

export default async function Mine({ searchParams }: PageProps<"/patient/appointments">) {
  const { id, tz } = await requireRole("patient");
  const booked = "booked" in (await searchParams);
  const all = await listMine(id);
  const active = (a: Appointment) => a.starts_at > new Date() && (a.status === "requested" || a.status === "approved");
  const coming = all.filter(active);
  const rest = all.filter((a) => !active(a)).reverse();

  const item = (a: Appointment) => (
    <li key={a.id} className="flex items-start justify-between gap-4 border-b border-line py-4">
      <div>
        <b className="text-lg">{showDate(a.starts_at, tz)}, {showTime(a.starts_at, tz)}</b>
        <p className="text-soft">Dr. {a.doctor}, {a.specialty.toLowerCase()}</p>
        <p className="text-soft">{a.reason}</p>
        <p className={`mt-1 font-semibold ${active(a) ? "text-accent" : "text-soft"}`}>
          {a.status === "approved" && !active(a) ? "Done" : a.status === "requested" && !active(a) ? "Not answered" : words[a.status]}
        </p>
      </div>
      {active(a) && (
        <form action={cancel}>
          <input type="hidden" name="id" value={a.id} />
          <Submit className="btn btn-light" aria-label={`Cancel ${showDate(a.starts_at, tz)} with Dr. ${a.doctor}`}>Cancel</Submit>
        </form>
      )}
    </li>
  );

  return (
    <div className="max-w-xl">
      <h1>My appointments</h1>
      {booked && <p role="status" className="mt-4 rounded-lg bg-tint px-4 py-3 font-semibold">Your request was sent.</p>}
      {coming.length ? <ul className="mt-3">{coming.map(item)}</ul> : <p className="mt-3 text-soft">You have no appointments coming up.</p>}
      {rest.length > 0 && (
        <>
          <h2 className="mt-8">Past and canceled</h2>
          <ul>{rest.map(item)}</ul>
        </>
      )}
    </div>
  );
}
