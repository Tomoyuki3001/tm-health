import { answer } from "../app/actions.ts";
import type { Appointment } from "../lib/clinic.ts";
import { showDay, showTime } from "../lib/show.ts";
import { Submit } from "./Submit.tsx";

export function Requests({ requests, tz, today }: { requests: Appointment[]; tz: string; today: string }) {
  if (!requests.length) return <p className="mt-2 text-soft">You’ve answered every request.</p>;
  return (
    <ul>
      {requests.map((request) => {
        const day = showDay(request.starts_at, tz, today);
        return (
          <li key={request.id} className="border-b border-line py-4">
            <b className="text-lg">{request.patient}</b>
            <p className="text-soft">{day[0]!.toUpperCase() + day.slice(1)}, {showTime(request.starts_at, tz)}</p>
            <p className="text-soft">{request.reason}</p>
            <form action={answer} className="mt-3 grid grid-cols-2 gap-2.5">
              <input type="hidden" name="id" value={request.id} />
              <Submit name="answer" value="approved" className="btn" aria-label={`Approve ${request.patient}`}>Approve</Submit>
              <Submit name="answer" value="declined" className="btn btn-light" aria-label={`Decline ${request.patient}`}>Decline</Submit>
            </form>
          </li>
        );
      })}
    </ul>
  );
}
